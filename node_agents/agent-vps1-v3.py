import json
import re
import subprocess
import time
import sqlite3
import random
import string
import uuid
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 5000
AGENT_TOKEN = 'Your_token_here'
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

        # === 1. РОУТ: СОЗДАНИЕ КАСКАДНОЙ HYSTERIA 2 (Использует ID: 1) ===
        if clean_path == '/api/xui/cascade-hysteria/create':
            self.send_response(200)
            try:
                username = req_data.get('username', 'cascade_user')
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)
                target_email = f"{clean_user}_cascade"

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

                # Добавлен стартер статистики со всеми 10 полями для Хистерии!
                cursor.execute("DELETE FROM client_traffics WHERE email = ?;", (target_email,))
                cursor.execute("""
                    INSERT INTO client_traffics (id, inbound_id, enable, email, up, down, expiry_time, total, reset, last_online)
                    VALUES (NULL, 1, 1, ?, 0, 0, 0, 0, 0, 0);
                """, (target_email,))

                conn.commit()
                conn.close()
                subprocess.run("x-ui start", shell=True)

                return self._send_response(200, {"success": True, "auth": auth_string})
            except Exception as e:
                subprocess.run("x-ui start", shell=True)
                return self._send_response(500, {"success": False, "error": str(e)})

        # === 2. РОУТ: СОЗДАНИЕ КАСКАДНОГО VLESS (Использует ID: 2) ===
        elif clean_path == '/api/xui/cascade-vless/create':
            self.send_response(200)
            try:
                username = req_data.get('username', 'vless_user')
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)
                target_email = f"{clean_user}_vless"

                client_uuid = str(uuid.uuid4())
                sub_id_string = generate_random_string(16)
                now_ms = int(time.time() * 1000)

                subprocess.run("x-ui stop", shell=True)
                time.sleep(0.4)

                conn = sqlite3.connect(XUI_DB_PATH)
                cursor = conn.cursor()

                cursor.execute("SELECT settings FROM inbounds WHERE id = 2;")
                ib_row = cursor.fetchone()
                if ib_row:
                    ib_settings = json.loads(ib_row[0])
                    if "clients" not in ib_settings: ib_settings["clients"] = []
                    ib_settings["clients"].append({
                        "id": client_uuid, "flow": "", "email": target_email, "totalGB": 0, "expiryTime": 0,
                        "enable": True, "tgId": 0, "subId": sub_id_string, "limitIp": 2, "reset": 0
                    })
                    cursor.execute("UPDATE inbounds SET settings = ? WHERE id = 2;", (json.dumps(ib_settings, ensure_ascii=False),))

                cursor.execute("""
                    INSERT INTO clients (
                        email, sub_id, uuid, password, auth, flow, security, reverse, limit_ip, total_gb, expiry_time, enable, tg_id, group_name, comment, reset, created_at, updated_at
                    ) VALUES (?, ?, ?, '', '', '', 'auto', '', 2, 0, 0, 1, 0, '', '', 0, ?, ?);
                """, (target_email, sub_id_string, client_uuid, now_ms, now_ms))

                new_client_id = cursor.lastrowid
                cursor.execute("INSERT INTO client_inbounds (client_id, inbound_id, flow_override, created_at) VALUES (?, 2, '', ?);", (new_client_id, now_ms))

                # Добавлен стартер статистики со всеми 10 полями для VLESS!
                cursor.execute("DELETE FROM client_traffics WHERE email = ?;", (target_email,))
                cursor.execute("""
                    INSERT INTO client_traffics (id, inbound_id, enable, email, up, down, expiry_time, total, reset, last_online)
                    VALUES (NULL, 2, 1, ?, 0, 0, 0, 0, 0, 0);
                """, (target_email,))

                conn.commit()
                conn.close()
                subprocess.run("x-ui start", shell=True)

                return self._send_response(200, {"success": True, "uuid": client_uuid})
            except Exception as e:
                subprocess.run("x-ui start", shell=True)
                return self._send_response(500, {"success": False, "error": str(e)})

        # === РОУТ: МЯГКАЯ ЗАМОРОЗКА (ВЫКЛЮЧЕНИЕ ТАРИФА) ===
        elif clean_path == '/api/vpn/user/suspend':
            self.send_response(200)
            try:
                protocol = req_data.get('protocol')
                username = req_data.get('username')
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)

                # На VPS1: формируем точный email каскада
                target_email = f"{clean_user}_cascade" if 'Hysteria' in protocol else f"{clean_user}_vless"

                if os.path.exists(XUI_DB_PATH):
                    subprocess.run("x-ui stop", shell=True)
                    time.sleep(0.3)
                    conn = sqlite3.connect(XUI_DB_PATH)
                    cursor = conn.cursor()

                    # Мягко гасим тумблеры активности
                    cursor.execute("UPDATE client_traffics SET enable = 0 WHERE email = ?;", (target_email,))
                    cursor.execute("UPDATE clients SET enable = 0, updated_at = ? WHERE email = ?;", (int(time.time()*1000), target_email))

                    conn.commit()
                    conn.close()
                    subprocess.run("x-ui start", shell=True)
                    return self._send_response(200, {"success": True})

                return self._send_response(400, {"success": False, "error": "Database not found"})
            except Exception as e:
                subprocess.run("x-ui start", shell=True)
                return self._send_response(500, {"success": False, "error": str(e)})

        # === РОУТ: МЯГКАЯ РАЗБЛОКИРОВКА (ВКЛЮЧЕНИЕ ПРИ ОПЛАТЕ) ===
        elif clean_path == '/api/vpn/user/resume':
            self.send_response(200)
            try:
                protocol = req_data.get('protocol')
                username = req_data.get('username')
                clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)

                target_email = f"{clean_user}_cascade" if 'Hysteria' in protocol else f"{clean_user}_vless"

                if os.path.exists(XUI_DB_PATH):
                    subprocess.run("x-ui stop", shell=True)
                    time.sleep(0.3)
                    conn = sqlite3.connect(XUI_DB_PATH)
                    cursor = conn.cursor()

                    # Возвращаем пользователя в статус Active (1)
                    traffic_update = cursor.execute("UPDATE client_traffics SET enable = 1 WHERE email = ?;", (target_email,))
                    client_update = cursor.execute("UPDATE clients SET enable = 1, updated_at = ? WHERE email = ?;", (int(time.time()*1000), target_email))
                    if traffic_update.rowcount == 0 or client_update.rowcount == 0:
                        raise Exception(f"VPN account not found: {target_email}")

                    conn.commit()
                    conn.close()
                    subprocess.run("x-ui start", shell=True)
                    return self._send_response(200, {"success": True})

                return self._send_response(400, {"success": False, "error": "Database not found"})
            except Exception as e:
                subprocess.run("x-ui start", shell=True)
                return self._send_response(500, {"success": False, "error": str(e)})

        # === 3. РОУТ: ОЧИСТКА КОНКРЕТНОЙ VPN-СЕССИИ ПО ЕЁ ТОЧНОМУ EMAIL ===
        elif clean_path == '/api/xui/user/delete':
            self.send_response(200)
            try:
                exact_email = req_data.get('exact_email')
                if not exact_email:
                    # Запасной вариант для обратной совместимости, если пришел старый username
                    username = req_data.get('username', '')
                    clean_user = re.sub(r'[^a-zA-Z0-9_.-]', '', username)
                    exact_email = f"{clean_user}_vless" # или _cascade

                subprocess.run("x-ui stop", shell=True)
                time.sleep(0.4)

                conn = sqlite3.connect(XUI_DB_PATH)
                cursor = conn.cursor()

                # 1. Удаляем из настроек инбаундов строго того клиента, чей email совпал на 100%
                for ib_id in [1, 2]:
                    cursor.execute("SELECT settings FROM inbounds WHERE id = ?;", (ib_id,))
                    ib_row = cursor.fetchone()
                    if ib_row:
                        js = json.loads(ib_row[0])
                        if "clients" in js:
                            js["clients"] = [c for c in js["clients"] if c.get("email") != exact_email]
                            cursor.execute("UPDATE inbounds SET settings = ? WHERE id = ?;", (json.dumps(js, ensure_ascii=False), ib_id))

                cursor.execute("DELETE FROM client_traffics WHERE email = ?;", (exact_email,))

                # 3. Стираем из таблицы клиентов
                cursor.execute("SELECT id FROM clients WHERE email = ?;", (exact_email,))
                for row in cursor.fetchall():
                    client_id = row[0]
                    cursor.execute("DELETE FROM client_inbounds WHERE client_id = ?;", (client_id,))
                    cursor.execute("DELETE FROM clients WHERE id = ?;", (client_id,))

                conn.commit()
                conn.close()
                subprocess.run("x-ui start", shell=True)
                return self._send_response(200, {"success": True})
            except Exception as e:
                subprocess.run("x-ui start", shell=True)
                return self._send_response(500, {"success": False, "error": str(e)})
        else:
            self.send_response(404)
            return self._send_response(404, {"success": False, "error": "Route not found"})

def run():
    server_address = ('0.0.0.0', PORT)
    httpd = HTTPServer(server_address, AgentHTTPHandler)
    print(f"Cascade Agent running on port {PORT}...")
    httpd.serve_forever()

if __name__ == '__main__':
    run()
