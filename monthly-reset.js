const { Database } = require('bun:sqlite');
const db = new Database('/var/www/company/users.db');

async function runMonthlyReset() {
  console.log(`[БИЛЛИНГ] Запуск ежемесячной архивации и сброса трафика... ${new Date().toLocaleString()}`);
  
  // Получаем текущий год и месяц для метки админа (например, '2026-07')
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const billingPeriod = `${year}-${month}`;

  try {
    // Вытаскиваем все активные конфигурации пользователей
    const credentials = db.prepare('SELECT * FROM vpn_credentials').all();
    
    db.transaction(() => {
      for (const cred of credentials) {
        // Считаем, сколько пользователь реально потратил в уходящем месяце
        const monthlyUsed = Math.max(0, cred.total_used_mb - cred.period_start_mb);
        
        // 1. Сохраняем срез в историю для админки
        db.prepare(`
          INSERT INTO traffic_history (user_id, vpn_username, protocol, tariff_id, billing_period, used_mb)
          VALUES (?, ?, ?, ?, ?, ?);
        `).run(cred.user_id, cred.vpn_username, cred.protocol, cred.tariff_id, billingPeriod, monthlyUsed);
        
        // 2. Сбрасываем счетчик для клиента (выставляем старт нового периода равным текущему вечному значению)
        db.prepare(`
          UPDATE vpn_credentials 
          SET period_start_mb = total_used_mb 
          WHERE id = ?;
        `).run(cred.id);
        
        console.log(`[АРХИВ] Юзер ID ${cred.user_id} (${cred.vpn_username}): записано ${monthlyUsed.toFixed(2)} MB за период ${billingPeriod}. Счетчик сброшен.`);
      }
    })();
    
    console.log('[БИЛЛИНГ] Ежемесячный сброс и архивация трафика успешно завершены!');
  } catch (err) {
    console.error('[КРИТИЧЕСКАЯ ОШИБКА БИЛЛИНГА]:', err.message);
  }
}

runMonthlyReset();
