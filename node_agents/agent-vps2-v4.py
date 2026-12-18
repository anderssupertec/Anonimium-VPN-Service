import json
import re
import subprocess
import time
import sqlite3
import random
import string
import uuid
import os
import ipaddress
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 5000
AGENT_TOKEN = 'Your_secret_token'
VPNCMD_PATH = '/usr/local/vpnserver/vpncmd'
HUB_NAME = 'Hub_name_here'
HUB_PASSWORD = 'Password_here'

AWG_CONFIG_PATH = '/etc/amnezia/amneziawg/awg0.conf'
AWG_SERVER_PUB_KEY = 'Server_public_key_here'
XUI_DB_PATH = '/etc/x-ui/x-ui.db'

def generate_random_string(length=16):
    chars = string.ascii_lowercase + string.digits
    return ''.join(random.choice(chars) for _ in range(length))

class AgentHTTPHandler(BaseHTTPRequestHandler):

    def _send_response(self, status, data):
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode('utf-8'))

    def _check_auth(self):
        token = self.headers.get('X-Agent-Token')
        if token != AGENT_TOKEN:
            self.send_response(403)
            self._send_response(403, {"success": False, "error": "Forbidden"})
            return False
        return True

    def _run_vpncmd(self, cmd_string):
        full_command = f'{VPNCMD_PATH} localhost /SERVER /PASSWORD:{HUB_PASSWORD} /IN:/tmp/cmd.txt'
        with open('/tmp/cmd.txt', 'w') as tf:
            tf.write(f"Hub {HUB_NAME}\n{cmd_string}\n")
        try:
            result = subprocess.run(full_command, shell=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=5)
            if result.returncode != 0:
                raise Exception(result.stderr.strip() or result.stdout.strip() or 'vpncmd command failed')
            return result.stdout
        except Exception as e:
            raise Exception(f"SSTP Error: {str(e)}")

    def do_POST(self):
        if not self._check_auth():
            return

        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length).decode('utf-8')
        try:
            req_data = json.loads(post_data) if post_data else {}
        except Exception:
            self.send_response(400)
            return self._send_response(400, {"success": False, "error": "Invalid JSON"})

        clean_path = self.path.rstrip('/')

        # === 1. РОУТ: СОЗДАНИЕ SSTP ===
        if clean_path == '/api/sstp/user/create':
            self.send_response(200)
            username = req_data.get('username')
            password = req_data.get('password')
            email = req_data.get('email', 'none')
            if not username or not password:
                return self._send_response(400, {"success": False, "error": "Missing params"})
            try:
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)
                clean_email = re.sub(r'[^a-zA-Z0-9@._-]', '', email)
                self._run_vpncmd(f"UserCreate {clean_user} /GROUP:none /REALNAME:none /NOTE:{clean_email}")
                self._run_vpncmd(f"UserPasswordSet {clean_user} /PASSWORD:{password}")
                return self._send_response(200, {"success": True, "message": "SSTP OK"})
            except Exception as e:
                return self._send_response(500, {"success": False, "error": str(e)})

        # === 2. РОУТ: СОЗДАНИЕ AMNEZIAWG ДЛЯ VPS2 ===
        elif clean_path == '/api/awg/user/create':
            self.send_response(200)
            username = req_data.get('username')
            if not username:
                return self._send_response(400, {"success": False, "error": "Missing username"})
            try:
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)
                with open(AWG_CONFIG_PATH, 'r') as f:
                    conf_content = f.read()

                used_ips = [int(ip) for ip in re.findall(r'192\.168\.31\.(\d+)', conf_content)]
                next_ip_suffix = 2
                while next_ip_suffix in used_ips:
                    next_ip_suffix += 1

                if next_ip_suffix > 254:
                    return self._send_response(500, {"success": False, "error": "Subnet IP limit reached"})

                client_ip = f"192.168.31.{next_ip_suffix}"
                client_priv = subprocess.run("awg genkey", shell=True, stdout=subprocess.PIPE, text=True).stdout.strip()
                client_pub = subprocess.run(f"echo '{client_priv}' | awg pubkey", shell=True, stdout=subprocess.PIPE, text=True).stdout.strip()

                subprocess.run(f"sudo awg set awg0 peer {client_pub} allowed-ips {client_ip}/32", shell=True, check=True)
                with open(AWG_CONFIG_PATH, "a") as conf_file:
                    conf_file.write(f"\n\n# User: {clean_user}\n[Peer]\nPublicKey = {client_pub}\nAllowedIPs = {client_ip}/32")

                wg_config = f"""[Interface]
PrivateKey = {client_priv}
Address = {client_ip}/32
DNS = 1.1.1.1
MTU = 1280
Jc = 5
Jmin = 69
Jmax = 173
S1 = 34
S2 = 17
S3 = 14
S4 = 8
H1 = 173286222-199844754
H2 = 548766648-952493679
H3 = 1308758416-1499516567
H4 = 1647537211-1953852443
I1 = <r 235>

[Peer]
PublicKey = {AWG_SERVER_PUB_KEY}
Endpoint = x.x.x.x:51052
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 33"""
                return self._send_response(200, {"success": True, "config": wg_config.strip()})
            except Exception as e:
                return self._send_response(500, {"success": False, "error": str(e)})

        # === 3. РОУТ: СОЗДАНИЕ HYSTERIA 2 VPS2 ===
        elif clean_path == '/api/xui/user/create' or clean_path == '/api/xui/user/create':
            self.send_response(200)
            try:
                username = req_data.get('username', 'web_user')
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)
                target_email = f"{clean_user}_web"

                auth_string = generate_random_string(16)
                sub_id_string = generate_random_string(16)
                uuid_string = str(uuid.uuid4())
                password_string = generate_random_string(16)
                now_ms = int(time.time() * 1000)

                subprocess.run("x-ui stop", shell=True)
                time.sleep(0.4)

                conn = sqlite3.connect(XUI_DB_PATH)
                cursor = conn.cursor()

                cursor.execute("SELECT settings FROM inbounds WHERE id = 1;")
                ib_row = cursor.fetchone()
                if ib_row:
                    ib_settings = json.loads(ib_row[0])
                    if "clients" not in ib_settings: ib_settings["clients"] = []
                    ib_settings["clients"].append({
                        "auth": auth_string, "comment": "", "created_at": now_ms, "email": target_email,
                        "enable": True, "expiryTime": 0, "limitIp": 2, "reset": 0, "subId": sub_id_string,
                        "tgId": 0, "totalGB": 0, "updated_at": now_ms
                    })
                    cursor.execute("UPDATE inbounds SET settings = ? WHERE id = 1;", (json.dumps(ib_settings, ensure_ascii=False),))

                cursor.execute("""
                    INSERT INTO clients (
                        email, sub_id, uuid, password, auth, flow, security, reverse, limit_ip, total_gb, expiry_time, enable, tg_id, group_name, comment, reset, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                """, (target_email, sub_id_string, uuid_string, password_string, auth_string, "", "auto", "", 2, 0, 0, 1, 0, "", "", 0, now_ms, now_ms))

                new_client_id = cursor.lastrowid
                cursor.execute("INSERT INTO client_inbounds (client_id, inbound_id, flow_override, created_at) VALUES (?, 1, '', ?);", (new_client_id, now_ms))

                cursor.execute("DELETE FROM client_traffics WHERE email = ?;", (target_email,))
                cursor.execute("""
                    INSERT OR IGNORE INTO client_traffics (id, inbound_id, enable, email, up, down, expiry_time, total, reset, last_online)
                    VALUES (NULL, 1, 1, ?, 0, 0, 0, 0, 0, 0);
                """, (target_email,))

                conn.commit()
                conn.close()
                subprocess.run("x-ui start", shell=True)

                return self._send_response(200, {"success": True, "auth": auth_string})
            except Exception as e:
                subprocess.run("x-ui start", shell=True)
                return self._send_response(500, {"success": False, "error": str(e)})

        # === 4. РОУТ: УДАЛЕНИЕ AMNEZIAWG ===
        elif clean_path == '/api/awg/user/delete':
            self.send_response(200)
            try:
                username = req_data.get('username')
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)

                with open(AWG_CONFIG_PATH, 'r') as f:
                    content = f.read()

                pattern = r'# User: ' + re.escape(clean_user) + r'\n\[Peer\]\nPublicKey = ([^\n]+)'
                match = re.search(pattern, content)

                if match:
                    pub_key = match.group(1).strip()
                    subprocess.run(f"sudo awg set awg0 peer {pub_key} remove", shell=True)

                    block_pattern = r'\n\n# User: ' + re.escape(clean_user) + r'\n\[Peer\]\nPublicKey = [^\n]+\nAllowedIPs = [^\n]+'
                    new_content = re.sub(block_pattern, '', content)
                    with open(AWG_CONFIG_PATH, 'w') as f:
                        f.write(new_content)

                return self._send_response(200, {"success": True})
            except Exception as e:
                return self._send_response(500, {"success": False, "error": str(e)})

        # === 5. РОУТ: ТОЧЕЧНОЕ УДАЛЕНИЕ HYSTERIA 2 ===
        elif clean_path == '/api/xui/user/delete':
            self.send_response(200)
            try:
                exact_email = req_data.get('exact_email')
                username = req_data.get('username')
                target_email = exact_email if exact_email else f"{re.sub(r'[^a-zA-Z0-9_.-]', '', username)}_web"

                subprocess.run("x-ui stop", shell=True)
                time.sleep(0.4)

                conn = sqlite3.connect(XUI_DB_PATH)
                cursor = conn.cursor()

                cursor.execute("SELECT settings FROM inbounds WHERE id = 1;")
                ib_row = cursor.fetchone()
                if ib_row:
                    ib_settings = json.loads(ib_row[0])
                    if "clients" in ib_settings:
                        ib_settings["clients"] = [c for c in ib_settings["clients"] if c.get("email") != target_email]
                        cursor.execute("UPDATE inbounds SET settings = ? WHERE id = 1;", (json.dumps(ib_settings, ensure_ascii=False),))

                cursor.execute("SELECT id FROM clients WHERE email = ?;", (target_email,))
                row = cursor.fetchone()
                if row:
                    client_id = row[0]
                    cursor.execute("DELETE FROM client_inbounds WHERE client_id = ?;", (client_id,))
                    cursor.execute("DELETE FROM clients WHERE id = ?;", (client_id,))
                    cursor.execute("DELETE FROM client_traffics WHERE email = ?;", (target_email,))

                conn.commit()
                conn.close()
                subprocess.run("x-ui start", shell=True)
                return self._send_response(200, {"success": True})
            except Exception as e:
                subprocess.run("x-ui start", shell=True)
                return self._send_response(500, {"success": False, "error": str(e)})

        # === РОУТ ВРЕМЕННОЙ БЛОКИРОВКИ (ВЫКЛЮЧЕНИЯ) КОНФИГУРАЦИЙ ===
        elif clean_path == '/api/vpn/user/suspend':
            self.send_response(200)
            try:
                protocol = req_data.get('protocol')
                username = req_data.get('username')
                pub_key = req_data.get('public_key') # Передаем с сайта для AWG
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)

                # А) Для MHSanaei Hysteria 2: переводим в Inactive (0)
                if os.path.exists(XUI_DB_PATH) and 'Hysteria' in protocol:
                    target_email = f"{clean_user}_web"
                    subprocess.run("x-ui stop", shell=True)
                    time.sleep(0.3)
                    conn = sqlite3.connect(XUI_DB_PATH)
                    cursor = conn.cursor()
                    cursor.execute("UPDATE client_traffics SET enable = 0 WHERE email = ?;", (target_email,))
                    cursor.execute("UPDATE clients SET enable = 0, updated_at = ? WHERE email = ?;", (int(time.time()*1000), target_email))
                    conn.commit()
                    conn.close()
                    subprocess.run("x-ui start", shell=True)
                    return self._send_response(200, {"success": True})

                elif protocol == 'SSTP':
                    # Переводим политику доступа SoftEther в Disable (Отключено)
                    self._run_vpncmd(f"UserPolicyTypeSet {clean_user} /POLICY:Access /VALUE:Disable")
                    return self._send_response(200, {"success": True})

                elif protocol == 'AmneziaWG20' and pub_key:
                    # 1. Мгновенно выкидываем пира из оперативной памяти ядра Linux
                    subprocess.run(f"sudo awg set awg0 peer {pub_key} remove", shell=True)

                    # 2. Вырезаем блок пира из файла конфига awg0.conf
                    if os.path.exists(AWG_CONFIG_PATH):
                        with open(AWG_CONFIG_PATH, 'r') as f:
                            content = f.read()
                        block_pattern = r'\n\n# User: ' + re.escape(clean_user) + r'\n\[Peer\]\nPublicKey = [^\n]+\nAllowedIPs = [^\n]+'
                        new_content = re.sub(block_pattern, '', content)
                        with open(AWG_CONFIG_PATH, 'w') as f:
                            f.write(new_content)
                    return self._send_response(200, {"success": True})

                return self._send_response(400, {"success": False, "error": "Unknown protocol"})
            except Exception as e:
                return self._send_response(500, {"success": False, "error": str(e)})

        # === РОУТ РАЗБЛОКИРОВКИ (ВКЛЮЧЕНИЯ) ТЕХ ЖЕ САМЫХ КОНФИГУРАЦИЙ ===
        elif clean_path == '/api/vpn/user/resume':
            self.send_response(200)
            try:
                protocol = req_data.get('protocol')
                username = req_data.get('username')
                pub_key = req_data.get('public_key')
                client_ip = req_data.get('client_ip') # Передаем IP обратно
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)

                # А) Для MHSanaei Hysteria 2: возвращаем в Active (1)
                if os.path.exists(XUI_DB_PATH) and 'Hysteria' in protocol:
                    target_email = f"{clean_user}_web"
                    subprocess.run("x-ui stop", shell=True)
                    time.sleep(0.3)
                    conn = sqlite3.connect(XUI_DB_PATH)
                    cursor = conn.cursor()
                    traffic_update = cursor.execute("UPDATE client_traffics SET enable = 1 WHERE email = ?;", (target_email,))
                    client_update = cursor.execute("UPDATE clients SET enable = 1, updated_at = ? WHERE email = ?;", (int(time.time()*1000), target_email))
                    if traffic_update.rowcount == 0 or client_update.rowcount == 0:
                        raise Exception(f"Hysteria account not found: {target_email}")
                    conn.commit()
                    conn.close()
                    subprocess.run("x-ui start", shell=True)
                    return self._send_response(200, {"success": True})

                elif protocol == 'SSTP':
                    # Возвращаем политику доступа SoftEther в Enable (Включено)
                    self._run_vpncmd(f"UserPolicyTypeSet {clean_user} /POLICY:Access /VALUE:Enable")
                    return self._send_response(200, {"success": True})

                elif protocol == 'AmneziaWG20' and pub_key and client_ip:
                    clean_ip = client_ip.split('/')[0] # Отрезаем маску если прилетела с /24 или /32
                    if not re.fullmatch(r'[A-Za-z0-9+/]{43}=', pub_key):
                        return self._send_response(400, {"success": False, "error": "Invalid WireGuard public key"})
                    try:
                        parsed_ip = ipaddress.ip_address(clean_ip)
                    except ValueError:
                        return self._send_response(400, {"success": False, "error": "Invalid client IP"})
                    if parsed_ip.version != 4:
                        return self._send_response(400, {"success": False, "error": "Only IPv4 client addresses are supported"})

                    # 1. Восстанавливаем пира в ядре. Не подтверждаем успех, если команда не выполнилась.
                    result = subprocess.run(
                        ['sudo', 'awg', 'set', 'awg0', 'peer', pub_key, 'allowed-ips', f'{clean_ip}/32'],
                        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=5
                    )
                    if result.returncode != 0:
                        raise Exception(result.stderr.strip() or 'AmneziaWG resume command failed')

                    # 2. Восстанавливаем блок в конфиге без дублирования при повторном Postback.
                    peer_block = f"# User: {clean_user}\n[Peer]\nPublicKey = {pub_key}\nAllowedIPs = {clean_ip}/32"
                    if os.path.exists(AWG_CONFIG_PATH):
                        with open(AWG_CONFIG_PATH, 'r') as f:
                            config_content = f.read()
                    else:
                        config_content = ''

                    peer_pattern = (
                        r'(?m)^# User: ' + re.escape(clean_user) +
                        r'\n\[Peer\]\nPublicKey = [^\n]+\nAllowedIPs = [^\n]+'
                    )
                    if re.search(peer_pattern, config_content):
                        config_content = re.sub(peer_pattern, peer_block, config_content, count=1)
                    else:
                        config_content = config_content.rstrip() + "\n\n" + peer_block + "\n"

                    with open(AWG_CONFIG_PATH, 'w') as f:
                        f.write(config_content)
                    return self._send_response(200, {"success": True})

                return self._send_response(400, {"success": False, "error": "Missing params"})
            except Exception as e:
                return self._send_response(500, {"success": False, "error": str(e)})


        # === 6. РОУТ: УДАЛЕНИЕ SSTP ===
        elif clean_path == '/api/sstp/user/delete':
            self.send_response(200)
            try:
                username = req_data.get('username')
                if not username:
                    return self._send_response(400, {"success": False, "error": "Missing username"})
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)
                self._run_vpncmd(f"UserDelete {clean_user}")
                return self._send_response(200, {"success": True})
            except Exception as e:
                return self._send_response(500, {"success": False, "error": str(e)})
        else:
            self.send_response(404)
            return self._send_response(404, {"success": False, "error": "Route not found"})

def run():
    server_address = ('0.0.0.0', PORT)
    httpd = HTTPServer(server_address, AgentHTTPHandler)
    print(f"Agent running on port {PORT}...")
    httpd.serve_forever()

if __name__ == '__main__':
    run()
