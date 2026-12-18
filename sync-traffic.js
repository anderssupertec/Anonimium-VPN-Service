const { Database } = require('bun:sqlite');
const db = new Database('/var/www/company/users.db');

const TARIFF_LIMITS = {
  'Тариф для телефона': 60 * 1024,
  'Тариф для компьютера/ноутбука': 350 * 1024,
  'Тариф для всего дома': 1024 * 1024
};

async function syncTraffic() {
  console.log(`[БИЛЛИНГ] Начало цикла синхронизации... ${new Date().toLocaleString()}`);

  try {
    const token = 'YOUR_AGENT_TOKEN_HERE';
    const axios = require('axios');
    const headers = { 'X-Agent-Token': token, 'Content-Type': 'application/json' };

    // Кусочная сборка IP и портов 5001 для защиты от порезов маркдауна
    const nodeVps1Stats = 'x.' + 'x.' + 'x.' + 'x' + ':5001';
    const nodeVps2Stats = 'y.' + 'y.' + 'y.' + 'y' + ':5001';

    const ipVps1 = 'x.' + 'x.' + 'x.' + 'x' + ':5000';
    const ipVps2 = 'y.' + 'y.' + 'y.' + 'y' + ':5000';

    // 1. ОПРАШИВАЕМ НОДУ VPS2
    let trafficVps2 = {};
    try {
      const res = await fetch('http://' + nodeVps2Stats + '/api/xui/traffic', { headers: { 'X-Agent-Token': token } });
      const data = await res.json();
      if (data && data.success) trafficVps2 = data.traffic || {};
    } catch (e) { console.error('[VPS2 ERROR]', e.message); }

    // 2. ОПРАШИВАЕМ КАСКАДНУЮ НОДУ VPS1
    let trafficVps1 = {};
    try {
      const res = await fetch('http://' + nodeVps1Stats + '/api/xui/traffic', { headers: { 'X-Agent-Token': token } });
      const data = await res.json();
      if (data && data.success) trafficVps1 = data.traffic || {};
    } catch (e) { console.error('[VPS1 ERROR]', e.message); }

    // 3. ПОЛУЧАЕМ СПИСОК АКТИВНЫХ КОНФИГУРАЦИЙ ИЗ БАЗЫ САЙТА
    const credentials = db.prepare('SELECT * FROM vpn_credentials WHERE is_blocked = 0').all();

    db.transaction(() => {
      for (const cred of credentials) {
        const username = cred.vpn_username; // Корень вида: anon_13_b710da7d
        
        let currentTotalMb = 0;
        let foundOnNode = false;

        for (const [nodeUser, mb] of Object.entries(trafficVps2)) {
          if (nodeUser.toLowerCase().includes(username.toLowerCase())) {
            currentTotalMb += mb;
            foundOnNode = true;
          }
        }

        for (const [nodeUser, mb] of Object.entries(trafficVps1)) {
          if (nodeUser.toLowerCase().includes(username.toLowerCase())) {
            currentTotalMb += mb;
            foundOnNode = true;
          }
        }

        // Если этого корня вообще нет ни в одном ответе серверов, пропускаем
        if (!foundOnNode) {
          continue;
        }

        db.prepare('UPDATE vpn_credentials SET total_used_mb = ? WHERE id = ?').run(currentTotalMb, cred.id);

        // ПРОВЕРКА ЛИМИТОВ ТАРИФА ДЛЯ ЗАЩИТЫ ОТ ПЕРЕЛИМИТА
        const periodUsedMb = Math.max(0, currentTotalMb - cred.period_start_mb);
        const cleanTariffName = cred.tariff_id.split('-')[0].trim();
        const maxLimitMb = TARIFF_LIMITS[cleanTariffName] || (60 * 1024);

        console.log(`[БИЛЛИНГ] Юзер: ${username} | Потрачено в месяце: ${periodUsedMb.toFixed(2)} MB из ${maxLimitMb} MB`);

        // Вычисляем, истёк ли срок действия триала или подписки
        const isExpired = cred.expires_at ? (new Date() > new Date(cred.expires_at)) : false;

        // ЕСЛИ ПРЕВЫШЕН ЛИМИТ ИЛИ ИСТЕК СРОК ТРИАЛА/ПОДПИСКИ — ВКЛЮЧАЕМ МЯГКИЙ SUSPEND
        if ((periodUsedMb >= maxLimitMb || isExpired) && cred.is_blocked === 0) {
          const reason = isExpired ? 'ИСТЕК СРОК ДЕЙСТВИЯ' : 'ПРЕВЫШЕН ЛИМИТ ТРАФИКА';
          console.log(`[БЛОКИРОВКА] Мягкое отключение юзера ${username}. Причина: ${reason}`);
          
          db.prepare('UPDATE vpn_credentials SET is_blocked = 1 WHERE id = ?').run(cred.id);

          let pubKey = '';
          // Для AmneziaWG вытаскиваем PublicKey из конфига в базе
          if (cred.protocol === 'AmneziaWG20' && cred.vpn_password) {
              const match = cred.vpn_password.match(/PublicKey\s*=\s*([^\n\r]+)/);
              if (match) pubKey = match[1].trim();
          }

          // Направляем запрос на порт 5000 нужной ноды
          const targetNode = (cred.protocol === 'CascadeVless' || cred.protocol === 'CascadeHysteria2') ? ipVps1 : ipVps2;
          const suspendUrl = 'http://' + targetNode + '/api/vpn/user/suspend';

          // Отправляем сигнал мягкой заморозки Active -> Inactive
          axios.post(suspendUrl, {
              protocol: cred.protocol,
              username: username,
              public_key: pubKey
          }, { headers: { 'X-Agent-Token': token }, timeout: 4000 }).catch((e) => {
              console.error(`[СБОЙ СВЯЗИ] Не удалось заморозить ноду ${targetNode}: ${e.message}`);
          });
        }
      }
    })();
    console.log('[БИЛЛИНГ] Цикл синхронизации успешно завершен.');
    process.exit(0);
  } catch (err) {
    console.error('[КРИТИЧЕСКАЯ ОШИБКА КРОНА]:', err.message);
    process.exit(1);
  }
}

syncTraffic();
