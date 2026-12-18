const express = require('express');
const nodemailer = require('nodemailer');

// Настройка SMTP транспорта Brevo
const transporter = nodemailer.createTransport({
    host: 'smtp-relay.brevo.com',
    port: 587,
    auth: {
        user: 'user@user.com',
        pass: 'Hash_key'                
    }
});
const path = require('path');
const { Database } = require('bun:sqlite'); 
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const cookieParser = require('cookie-parser');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// База данных
const db = new Database(path.join(__dirname, 'users.db'));
db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        fingerprint TEXT NOT NULL,
        status TEXT DEFAULT 'active',
        verification_token TEXT,
        token_expires DATETIME,
        verification_code TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`).run();

const userColumns = db.prepare('PRAGMA table_info(users)').all();
if (!userColumns.some((column) => column.name === 'telegram_id')) {
    db.exec('ALTER TABLE users ADD COLUMN telegram_id TEXT');
}
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id) WHERE telegram_id IS NOT NULL');

// Серверные сессии: в БД хранится только SHA-256-хэш токена из HttpOnly cookie.
db.prepare(`
    CREATE TABLE IF NOT EXISTS user_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
`).run();

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_COOKIE_OPTIONS = {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    maxAge: SESSION_TTL_MS
};

function hashSessionToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

function createUserSession(userId, res) {
    const token = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

    db.prepare('DELETE FROM user_sessions WHERE user_id = ? AND expires_at <= ?').run(userId, new Date().toISOString());
    db.prepare('INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
        .run(userId, hashSessionToken(token), expiresAt);

    res.cookie('session', token, SESSION_COOKIE_OPTIONS);
}

function requireUserSession(req, res, next) {
    const token = req.cookies?.session;
    if (!token || typeof token !== 'string' || !/^[a-f0-9]{80}$/.test(token)) {
        return res.status(401).json({ success: false, code: 'AUTH_REQUIRED', error: 'Требуется авторизация.' });
    }

    const tokenHash = hashSessionToken(token);
    const session = db.prepare(`
        SELECT s.user_id, s.expires_at, u.email, u.status
        FROM user_sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ?
    `).get(tokenHash);

    if (!session || session.status !== 'active' || session.expires_at <= new Date().toISOString()) {
        if (session) db.prepare('DELETE FROM user_sessions WHERE token_hash = ?').run(tokenHash);
        res.clearCookie('session', SESSION_COOKIE_OPTIONS);
        return res.status(401).json({ success: false, code: 'SESSION_EXPIRED', error: 'Сессия истекла. Войдите снова.' });
    }

    req.user = { id: session.user_id, email: session.email };
    next();
}

// Административный доступ выдаётся только аккаунтам из серверного allowlist.
// ADMIN_EMAILS задаётся в окружении auth-сервиса, например: admin@example.com,ops@example.com
// При отсутствии настройки доступ закрыт (fail closed).
function requireAdmin(req, res, next) {
    return requireUserSession(req, res, () => {
        const adminEmails = (process.env.ADMIN_EMAILS || '')
            .split(',')
            .map((email) => email.trim().toLowerCase())
            .filter(Boolean);

        if (adminEmails.length === 0) {
            return res.status(503).json({
                success: false,
                code: 'ADMIN_ACCESS_NOT_CONFIGURED',
                error: 'Административный доступ не настроен на сервере.'
            });
        }

        if (!adminEmails.includes(String(req.user.email || '').toLowerCase())) {
            return res.status(403).json({
                success: false,
                code: 'ADMIN_REQUIRED',
                error: 'Недостаточно прав для выполнения операции.'
            });
        }

        next();
    });
}

// Защищённый выход: отзываем серверную сессию и очищаем cookie.
app.post('/api/auth/logout', requireUserSession, (req, res) => {
    const token = req.cookies.session;
    db.prepare('DELETE FROM user_sessions WHERE token_hash = ?').run(hashSessionToken(token));
    res.clearCookie('session', SESSION_COOKIE_OPTIONS);
    res.json({ success: true });
});

// Проверка текущей сессии для клиента и диагностики.
app.get('/api/auth/session', requireUserSession, (req, res) => {
    res.json({ success: true, user: req.user });
});

db.prepare(`
    CREATE TABLE IF NOT EXISTS vpn_credentials (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        subscription_id INTEGER DEFAULT 0,
        tariff_id TEXT NOT NULL,
        protocol TEXT NOT NULL,
        vpn_username TEXT NOT NULL,
        vpn_password TEXT NOT NULL,
        total_used_mb REAL DEFAULT 0,
        period_start_mb REAL DEFAULT 0,
        is_blocked INTEGER DEFAULT 0,
        expires_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )
`).run();

// Заказы Cardlink. Сумма и состав заказа фиксируются сервером до обращения к шлюзу.
db.exec(`
    CREATE TABLE IF NOT EXISTS payment_orders (
        order_id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        amount_minor INTEGER NOT NULL,
        currency TEXT NOT NULL DEFAULT 'RUB',
        status TEXT NOT NULL DEFAULT 'PENDING',
        trs_id TEXT UNIQUE,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        paid_at TEXT,
        FOREIGN KEY(user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS payment_order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id TEXT NOT NULL,
        subscription_id INTEGER NOT NULL,
        tariff_id TEXT NOT NULL,
        item_type TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_amount_minor INTEGER NOT NULL,
        FOREIGN KEY(order_id) REFERENCES payment_orders(order_id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_payment_orders_user ON payment_orders(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_payment_order_items_order ON payment_order_items(order_id);
`);

// Роуты API
app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, password, username, visitorId } = req.body;
        if (username) return res.json({ success: true, message: 'Регистрация успешна!' });

        if (!email || !password) return res.status(400).json({ success: false, error: 'Заполните поля.' });

        const cleanEmail = email.toLowerCase().trim();
        const currentFingerprint = visitorId ? visitorId.trim() : "";

        // 1. Ищем по email
        let existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

        // 2. Ищем по фингерпринту для защиты триал-периода
        if (!existingUser && currentFingerprint !== "") {
            existingUser = db.prepare('SELECT * FROM users WHERE fingerprint = ?').get(currentFingerprint);
            if (existingUser) {
                return res.status(409).json({ success: false, error: 'С этого устройства уже была регистрация триал-периода.' });
            }
        }

        if (existingUser) return res.status(409).json({ success: false, code: 'ALREADY_REGISTERED', error: 'Этот Email уже занят.' });

        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Генерируем 6-значный цифровой код для подтверждения почты
        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        const token = crypto.randomBytes(32).toString('hex');
        const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        // Сохраняем пользователя со статусом 'pending' и кодом
        db.prepare(`
            INSERT INTO users (email, password, fingerprint, status, verification_token, token_expires, verification_code)
            VALUES (?, ?, ?, 'pending', ?, ?, ?)
        `).run(cleanEmail, hashedPassword, currentFingerprint, token, expires, verificationCode);

        // ОТПРАВЛЯЕМ ПИСЬМО ЧЕРЕЗ BREVO SMTP
        await transporter.sendMail({
            from: '"Company_name" <noreply@company.com>',
            to: cleanEmail,
            subject: 'Код подтверждения регистрации в Company',
            text: `Ваш код подтверждения: ${verificationCode}`,
            html: `<div style="font-family: Arial, sans-serif; padding: 20px;"><h2>Подтверждение регистрации</h2><p>Ваш код подтверждения для входа в Company:</p><h1 style="color: #4F46E5; letter-spacing: 4px;">${verificationCode}</h1><p style="color: #666; font-size: 12px;">Код действителен в течение 24 часов.</p></div>`
        });

        res.json({ success: true, requireVerification: true, message: 'Код подтверждения отправлен на вашу почту.' });
    } catch (err) {
        console.error("Ошибка при регистрации и отправке почты:", err);
        res.status(500).json({ success: false, error: 'Ошибка сервера при отправке почты.' });
    }
});
app.post('/api/auth/verify-code', (req, res) => {
    try {
        const { email, code } = req.body;
        if (!email || !code) return res.status(400).json({ success: false, error: 'Не все данные переданы.' });

        const cleanEmail = email.toLowerCase().trim();
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

        if (!user || user.verification_code !== String(code).trim()) {
            return res.status(400).json({ success: false, error: 'Неверный или устаревший код подтверждения.' });
        }

        // Активируем пользователя (status меняем на active, код стираем)
        db.prepare("UPDATE users SET status = 'active', verification_code = NULL WHERE email = ?").run(cleanEmail);

        res.json({ success: true, message: 'Почта успешно подтверждена!' });
    } catch (err) {
        console.error("Ошибка верификации:", err);
        res.status(500).json({ success: false, error: 'Ошибка сервера.' });
    }
});

// === РОУТ ДЛЯ ПОВТОРНОЙ ОТПРАВКИ КОДА (ЕСЛИ ПИСЬМО НЕ ПРИШЛО) ===
app.post('/api/auth/register/resend', async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ success: false, error: 'Email не указан.' });

        const cleanEmail = email.toLowerCase().trim();
        const user = db.prepare('SELECT id, status FROM users WHERE email = ?').get(cleanEmail);

        if (!user) return res.status(404).json({ success: false, error: 'Пользователь не найден.' });
        if (user.status === 'active') return res.status(400).json({ success: false, error: 'Этот аккаунт уже подтвержден.' });

        // Генерируем новый код
        const newCode = Math.floor(100000 + Math.random() * 900000).toString();
        db.prepare('UPDATE users SET verification_code = ? WHERE email = ?').run(newCode, cleanEmail);

        // Отправляем новое письмо через Brevo
        await transporter.sendMail({
            from: '"Company" <noreply@company.com>',
            to: cleanEmail,
            subject: 'Повторный код подтверждения в Company',
            text: `Ваш новый код подтверждения: ${newCode}`,
            html: `<div style="font-family: Arial, sans-serif; padding: 20px;"><h2>Повторный запрос кода</h2><p>Ваш новый код подтверждения регистрации:</p><h1 style="color: #4F46E5; letter-spacing: 4px;">${newCode}</h1></div>`
        });

        res.json({ success: true, message: 'Новый код успешно отправлен на вашу почту!' });
    } catch (err) {
        console.error("Ошибка при повторной отправке кода:", err);
        res.status(500).json({ success: false, error: 'Ошибка сервера при отправке кода.' });
    }
});

app.post('/api/auth/telegram-preload', async (req, res) => {
    try {
        const { initData } = req.body;
        if (!initData) {
            console.error("TG_LOG: Нет initData в запросе");
            return res.status(400).json({ success: false, error: 'Отсутствуют данные инициализации Telegram.' });
        }

        // 1. Безопасная проверка подписи initData
        const urlParams = new URLSearchParams(initData);
        const hash = urlParams.get('hash');
        urlParams.delete('hash');

        const dataCheckString = Array.from(urlParams.entries())
            .map(([key, value]) => `${key}=${value}`)
            .sort()
            .join('\n');

        // Берём токен из .env
        const botToken = process.env.TELEGRAM_BOT_TOKEN || "";
        if (!botToken) {
            console.error("TG_LOG: Переменная TELEGRAM_BOT_TOKEN пустая в .env!");
        }

        const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
        const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

        if (calculatedHash !== hash) {
            console.error("TG_LOG: Хэши не совпали! Возможная подмена данных.");
            return res.status(403).json({ success: false, error: 'Ошибка верификации данных Telegram.' });
        }

        // 2. Извлекаем объект пользователя
        const userRaw = urlParams.get('user');
        const tgUserData = JSON.parse(userRaw || '{}');
        const tgId = String(tgUserData.id);

        if (!tgId) {
            console.error("TG_LOG: Не удалось распарсить tgId из объекта user");
            return res.status(400).json({ success: false, error: 'Не удалось определить Telegram ID.' });
        }

        // 3. Ищем пользователя в SQLite базе по telegram_id
        let user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(tgId);

        // 4. Если пользователя нет — регистрируем автоматически
        if (!user) {
            const username = tgUserData.username || `tg_${tgId}`;
            const mockEmail = `${username}@telegram.company`.toLowerCase();
            
            const autoPassword = crypto.randomBytes(16).toString('hex');
            // Хэшируем автоматически сгенерированный пароль тем же bcrypt-модулем.
            const hashedPassword = await bcrypt.hash(autoPassword, 10);

            try {
                const result = db.prepare(`
                    INSERT INTO users (email, password, fingerprint, status, telegram_id)
                    VALUES (?, ?, 'tg_mini_app', 'active', ?)
                `).run(mockEmail, hashedPassword, tgId);
                
                user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertId);
                console.log(`TG_LOG: Успешно зарегистрирован новый пользователь ID: ${user.id}`);
            } catch (dbErr) {
                console.error("TG_LOG: Критическая ошибка записи в БД SQLite:", dbErr);
                return res.status(500).json({ success: false, error: 'Сбой при создании учетной записи.' });
            }
        }

        // 5. Создаём серверную сессию и устанавливаем HttpOnly cookie.
        createUserSession(user.id, res);

        console.log(`TG_LOG: Пользователь ${user.email} успешно авторизован по Telegram ID`);
        return res.json({
            success: true,
            user: {
                id: user.id,
                email: user.email
            }
        });

    } catch (err) {
        // Выводим точную ошибку в системный лог сервера!
        console.error("TG_LOG: Критическая ошибка внутри роута:", err);
        return res.status(500).json({ success: false, error: 'Внутренняя ошибка сервера верификации Telegram.' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ success: false, error: 'Заполните все поля.' });

        const cleanEmail = email.toLowerCase().trim();

        // 1. Ищем пользователя в базе данных
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
        if (!user) return res.status(401).json({ success: false, error: 'Неверный логин или пароль.' });

        // 2. Проверяем, активирован ли аккаунт
        if (user.status !== 'active') return res.status(403).json({ success: false, error: 'Пожалуйста, активируйте ваш аккаунт.' });

        // 3. Сверяем хэшированный пароль
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) return res.status(401).json({ success: false, error: 'Неверный логин или пароль.' });
        // 4. Создаём серверную сессию и устанавливаем HttpOnly cookie.
        createUserSession(user.id, res);

        res.json({
            success: true,
            user: {
                id: user.id,
                email: user.email
            }
        });
    } catch (err) {
        console.error("Ошибка при авторизации:", err);
        res.status(500).json({ success: false, error: 'Ошибка сервера при входе.' });
    }
});

// ЭНДПОИНТ АКТИВАЦИИ И ГЕНЕРАЦИИ КЛЮЧЕЙ VPN
app.post('/api/vpn/activate', requireUserSession, async (req, res) => {
    try {
        const { tariffId, protocol, subscriptionId } = req.body;
        const userId = req.user.id;
        console.log(`[БЭКЕНД ДЕБАГ] Пришел запрос активации. Юзер: ${userId}, Тариф: ${tariffId}, Протокол: ${protocol}, Принятый subId: ${subscriptionId}`);
        
        let finalTariffId = String(tariffId).trim();
        const lowerTariff = finalTariffId.toLowerCase();

        if (lowerTariff.includes('телефон') || lowerTariff.includes('phone') || lowerTariff.startsWith('1')) {
            if (lowerTariff.includes('3') || lowerTariff.endsWith('03')) finalTariffId = '103';
            else if (lowerTariff.includes('год') || lowerTariff.includes('12') || lowerTariff.endsWith('12')) finalTariffId = '112';
            else finalTariffId = '101';
        } else if (lowerTariff.includes('компьютер') || lowerTariff.includes('ноутбук') || lowerTariff.includes('pc') || lowerTariff.startsWith('2')) {
            if (lowerTariff.includes('3') || lowerTariff.endsWith('03')) finalTariffId = '203';
            else if (lowerTariff.includes('год') || lowerTariff.includes('12') || lowerTariff.endsWith('12')) finalTariffId = '212';
            else finalTariffId = '201';
        } else if (lowerTariff.includes('дом') || lowerTariff.includes('home') || lowerTariff.startsWith('3')) {
            if (lowerTariff.includes('3') || lowerTariff.endsWith('03')) finalTariffId = '303';
            else if (lowerTariff.includes('год') || lowerTariff.includes('12') || lowerTariff.endsWith('12')) finalTariffId = '312';
            else finalTariffId = '301';
        }

        if (!tariffId || !protocol) {
            return res.status(400).json({ success: false, error: 'Не все параметры переданы.' });
        }

        const requestedSubscriptionId = subscriptionId ? Number(subscriptionId) : null;
        const reservedSlot = requestedSubscriptionId
            ? db.prepare(`
                SELECT id, tariff_id, expires_at FROM vpn_credentials
                WHERE user_id = ? AND subscription_id = ?
                ORDER BY CASE WHEN protocol = 'EMPTY_SLOT' THEN 0 ELSE 1 END, id ASC
                LIMIT 1
            `).get(userId, requestedSubscriptionId)
            : null;

        if (requestedSubscriptionId && !reservedSlot) {
            return res.status(404).json({ success: false, code: 'SLOT_NOT_FOUND', error: 'Тарифный слот не найден. Обновите список подключений.' });
        }
        if (reservedSlot && String(reservedSlot.tariff_id) !== finalTariffId) {
            return res.status(409).json({ success: false, code: 'SLOT_TARIFF_MISMATCH', error: 'Выбранный слот относится к другому тарифу.' });
        }

        const existingCreds = db.prepare(
            'SELECT vpn_username, vpn_password FROM vpn_credentials WHERE user_id = ? AND tariff_id = ? AND protocol = ? AND subscription_id = ?'
        ).get(userId, finalTariffId, protocol, requestedSubscriptionId || 0);
        if (existingCreds) {
            return res.json({ success: true, isNew: false, username: existingCreds.vpn_username, password: existingCreds.vpn_password });
        }

        // ЗАЩИТА ТРИАЛА: Разрешаем бесплатный тест всех протоколов, но строго в рамках ОДНОГО первого тарифа!
        const firstConfig = db.prepare("SELECT tariff_id FROM vpn_credentials WHERE user_id = ? ORDER BY id ASC LIMIT 1").get(userId);
        
        if (firstConfig) {
            // Если пользователь запрашивает протокол из ДРУГОГО тарифа
            if (firstConfig.tariff_id !== finalTariffId) {
                // Проверяем оплату именно этого зарезервированного слота, а не любого другого тарифа пользователя.
                const isPaid = requestedSubscriptionId && db.prepare(`
                    SELECT id FROM vpn_credentials
                    WHERE user_id = ? AND tariff_id = ? AND subscription_id = ?
                      AND is_blocked = 0 AND expires_at IS NOT NULL AND expires_at <> 'Не активирован'
                    LIMIT 1
                `).get(userId, finalTariffId, requestedSubscriptionId);
                
                if (!isPaid) {
                    return res.status(403).json({ 
                        success: false, 
                        code: 'PAYMENT_REQUIRED', 
                        error: 'Тестовый период доступен только для одного тарифного плана. Для активации дополнительных тарифов перейдите к оплате во вкладке «Оплата».' 
                    });
                }
            }
        }

        // 2. Если это новый запрос — генерируем случайный уникальный логин и безопасный пароль
        const uniqueSuffix = crypto.randomBytes(4).toString('hex');
        const vpnUsername = `anon_${userId}_${uniqueSuffix}`;
        let vpnPassword = crypto.randomBytes(12).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 12);

        // 3. Если активируют SSTP — даем команду Python-агенту на VPS2
        if (protocol === 'SSTP') {
            try {
                // Напрямую шлем запрос Python-агенту
                const agentRes = await fetch('http://x.x.x.x:5000/api/sstp/user/create', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Agent-Token': 'Here_goes_token_hash'
                    },
                    body: JSON.stringify({ username: vpnUsername, password: vpnPassword })
                });
                
                const agentData = await agentRes.json();
                if (!agentData.success) {
                    return res.status(500).json({ success: false, error: 'Агент на удаленном сервере вернул ошибку.', details: agentData.error });
                }
            } catch (agentErr) {
                console.error("Ошибка связи с Python-агентом:", agentErr);
                return res.status(500).json({ success: false, error: 'Удаленный VPN-сервер недоступен. Проверьте UFW и службу агента.' });
            }
        }

        // 3.1 ЕСЛИ АКТИВИРУЮТ AMNEZIAWG
        if (protocol === 'AmneziaWG20') {
            try {
                const agentRes = await fetch('http://x.x.x.x:5000/api/awg/user/create', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Agent-Token': 'Here_goes_token_hash'
                    },
                    body: JSON.stringify({ username: vpnUsername, userId: userId })
                });
                
                const agentData = await agentRes.json();
                if (!agentData.success) {
                    return res.status(500).json({ success: false, error: 'Агент AmneziaWG вернул ошибку.', details: agentData.error });
                }

                // Записываем сгенерированную ссылку vpn:// в поле vpn_password, чтобы фронтенд забрал её
                vpnPassword = agentData.config;
            } catch (agentErr) {
                console.error("Ошибка связи с агентом AmneziaWG:", agentErr);
                return res.status(500).json({ success: false, error: 'Удаленный VPN-сервер AmneziaWG недоступен. Проверьте UFW.' });
            }
        }

        // === 3.2 АКТИВАЦИЯ HYSTERIA 2 ЧЕРЕЗ НЕЗАВИСИМЫЙ РОУТ АГЕНТА ===
        if (protocol === 'Hysteria2_DE') {
            const TARGET_IP = 'x.x.x.x';
            const AGENT_URL = 'http://' + TARGET_IP + ':5000/api/xui/user/create';
            const AGENT_TOKEN = 'Here_goes_token_hash';

            try {
                const axios = require('axios');
                const payload = { username: vpnUsername };

                const agentRes = await axios.post(AGENT_URL, JSON.stringify(payload), {
                    headers: { 
                        'Content-Type': 'application/json',
                        'X-Agent-Token': AGENT_TOKEN
                    }
                });

                if (!agentRes.data || !agentRes.data.success) {
                    return res.status(500).json({ 
                        success: false, 
                        error: 'Агент отклонил запись в базу SQLite.',
                        details: agentRes.data ? agentRes.data.error : 'No data'
                    });
                }

                const clientAuth = agentRes.data.auth;
                vpnPassword = `hysteria2://${clientAuth}@company.com:443?alpn=h3&fm=%7B%22udp%22%3A%5B%7B%22settings%22%3A%7B%22password%22%3A%22eoxlz4z1uc5ruqvx%22%7D%2C%22type%22%3A%22salamander%22%7D%5D%7D&fp=chrome&obfs=salamander&obfs-password=eoxlz4z1uc5ruqvx&security=tls&sni=company.com#Company_Hysteria2_DE`;
            } catch (err) {
                console.error("Ошибка SQL-моста Hysteria:", err.message);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Сбой сетевой связи с агентом базы данных Hysteria.',
                    details: err.message 
                });
            }
        }

        // === 3.3 АКТИВАЦИЯ КАСКАДНОЙ HYSTERIA 2 НА VPS1 ===
        if (protocol === 'CascadeHysteria2') {
            const CASCADE_IP = 'x.x.x.x';
            const AGENT_URL = 'http://' + CASCADE_IP + ':5000/api/xui/cascade-hysteria/create';
            const AGENT_TOKEN = 'Here_goes_token_hash';

            try {
                const axios = require('axios');
                const payload = { username: vpnUsername };

                const agentRes = await axios.post(AGENT_URL, JSON.stringify(payload), {
                    headers: { 'Content-Type': 'application/json', 'X-Agent-Token': AGENT_TOKEN }
                });

                if (!agentRes.data || !agentRes.data.success) {
                    return res.status(500).json({ success: false, error: 'Каскадный агент VPS1 отклонил запись Хистерии.' });
                }

                const clientAuth = agentRes.data.auth;

                vpnPassword = `hysteria2://${clientAuth}@company.com:443?alpn=h3&fm=%7B%22udp%22%3A%5B%7B%22settings%22%3A%7B%22password%22%3A%223z4bob1vqd0sk6a3%22%7D%2C%22type%22%3A%22salamander%22%7D%5D%7D&fp=safari&obfs=salamander&obfs-password=3z4bob1vqd0sk6a3&security=tls&sni=Company.com#CascadeVPS1`;

            } catch (err) {
                console.error("Ошибка каскада Hysteria:", err.message);
                return res.status(500).json({ success: false, error: 'Сбой сетевой связи с каскадным агентом Hysteria на VPS1.', details: err.message });
            }
        }

        // === 3.4 АКТИВАЦИЯ КАСКАДНОГО VLESS + xHTTP НА VPS1 ===
        if (protocol === 'CascadeVless') {
            const CASCADE_IP = 'x.x.x.x';
            const AGENT_URL = 'http://' + CASCADE_IP + ':5000/api/xui/cascade-vless/create';
            const AGENT_TOKEN = 'Here_goes_token_hash';

            try {
                const axios = require('axios');
                const payload = { username: vpnUsername };

                const agentRes = await axios.post(AGENT_URL, JSON.stringify(payload), {
                    headers: { 'Content-Type': 'application/json', 'X-Agent-Token': AGENT_TOKEN }
                });

                if (!agentRes.data || !agentRes.data.success) {
                    return res.status(500).json({ success: false, error: 'Каскадный агент VPS1 отклонил запись VLESS.' });
                }

                const clientUuid = agentRes.data.uuid;

                vpnPassword = `vless://${clientUuid}@company.com:443?alpn=h2%2Chttp%2F1.1%2Ch3&encryption=none&extra=%7B%22mode%22%3A%22auto%22%2C%22xPaddingBytes%22%3A%22100-1000%22%7D&fp=safari&host=company.com&mode=auto&path=%2Fapi%2Fv1%2Fupdate&security=tls&sni=company.com&type=xhttp&x_padding_bytes=100-1000#CascadeVPS1x`;

            } catch (err) {
                console.error("Ошибка каскада VLESS:", err.message);
                return res.status(500).json({ success: false, error: 'Сбой сетевой связи с каскадным агентом VLESS на VPS1.', details: err.message });
            }
        }

        // 4. Записываем успешно созданные учетные данные в локальную базу users.db
        // Выставляем дату окончания: строго берем уже существующую или создаем один раз 7 дней
        let trialExpireDate = null;
        const mainConfig = db.prepare("SELECT expires_at FROM vpn_credentials WHERE user_id = ? AND protocol <> 'EMPTY_SLOT' AND expires_at IS NOT NULL AND expires_at != 'Не активирован' ORDER BY id ASC LIMIT 1").get(userId);

        // Если слот уже оплачен, сохраняем именно его срок. Не подменяем его датой другого слота или триалом.
        if (reservedSlot?.expires_at && reservedSlot.expires_at !== 'Не активирован') {
            trialExpireDate = String(reservedSlot.expires_at);
        } else if (mainConfig && mainConfig.expires_at) {
            trialExpireDate = String(mainConfig.expires_at);
        } else {
            trialExpireDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        }

        const finalSubscriptionId = requestedSubscriptionId || (Date.now() + Math.floor(Math.random() * 1000));

        db.transaction(() => {
            // Убираем только техническую заглушку этого слота; остальные протоколы сохраняются.
            db.prepare("DELETE FROM vpn_credentials WHERE user_id = ? AND subscription_id = ? AND protocol = 'EMPTY_SLOT'")
                .run(userId, finalSubscriptionId);
            db.prepare(`
                INSERT INTO vpn_credentials (user_id, subscription_id, tariff_id, protocol, vpn_username, vpn_password, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(userId, finalSubscriptionId, finalTariffId, protocol, vpnUsername, vpnPassword, trialExpireDate);
        })();

        res.json({ success: true, isNew: true, username: vpnUsername, password: vpnPassword });
    } catch (err) {
        console.error("[КРИТИЧЕСКАЯ ОШИБКА БЭКЕНДА]:", err);
        res.status(500).json({ success: false, error: 'Внутренняя ошибка сервера при генерации конфигурации.' });
    }
});

// ЭНДПОИНТ ДЛЯ ЛИЧНОГО КАБИНЕТА: ПОЛУЧЕНИЕ ВСЕХ КОНФИГУРАЦИЙ ПОЛЬЗОВАТЕЛЯ С АВТОБЛОКИРОВКОЙ ПРОСРОЧЕК
app.post('/api/user/vpn-configs', requireUserSession, async (req, res) => {
    try {
        const userId = req.user.id;

        const query = 'SELECT id, subscription_id, tariff_id, protocol, vpn_username, vpn_password, total_used_mb, period_start_mb, is_blocked, expires_at, custom_note FROM vpn_credentials WHERE user_id = ? ORDER BY id DESC';
        const rows = db.prepare(query).all(userId);

        const axios = require('axios');
        const token = 'Here_goes_token_hash';
        const headers = { 'X-Agent-Token': token, 'Content-Type': 'application/json' };
        
        const ipVps1 = 'x.x.x.x:5000'; // Россия (Cascade)
        const ipVps2 = 'y.y.y.y:5000'; // Германия
        
        const todayStr = new Date().toISOString().split('T')[0]; // Текущая дата формата ГГГГ-ММ-ДД

        const configs = [];

        for (const r of rows) {
            let isBlockedStatus = r.is_blocked;

            // ДИНАМИЧЕСКИЙ АВТО-МЕНЕДЖЕР СРОКОВ ДЕЙСТВИЯ (ЗАЩИТА ОТ ВЕЧНОГО ТРИАЛА)
            if (r.expires_at && r.expires_at !== 'Не активирован' && r.is_blocked === 0) {
                // Если дата окончания тарифа в прошлом времени
                if (todayStr > r.expires_at) {
                    console.log(`[ПРОСРОЧКА ВЫЯВЛЕНА] Слот подписки ${r.subscription_id}, протокол ${r.protocol} истек (${r.expires_at}). Блокируем ноды...`);
                    
                    // 1. Атомарно гасим флаг активности в локальной базе SQLite сайта
                    db.prepare('UPDATE vpn_credentials SET is_blocked = 1 WHERE id = ?').run(r.id);
                    isBlockedStatus = 1;

                    // 2. Вычисляем параметры крипто-ключей AmneziaWG (если просрочен именно этот протокол)
                    let pubKey = '';
                    if (r.protocol === 'AmneziaWG20' && r.vpn_password) {
                        const lines = r.vpn_password.split('\n');
                        const pubLine = lines.find(l => l.includes('PublicKey'));
                        if (pubLine) pubKey = pubLine.split('=')[1].trim();
                    }

                    // 3. Отправляем асинхронную команду заморозки на удаленный сервер (VPS1 или VPS2)
                    const targetNode = (r.protocol === 'CascadeVless' || r.protocol === 'CascadeHysteria2') ? ipVps1 : ipVps2;
                    
                    axios.post(`http://${targetNode}/api/vpn/user/suspend`, {
                        protocol: r.protocol,
                        username: r.vpn_username,
                        public_key: pubKey
                    }, { headers, timeout: 3500 }).catch(e => console.error(`⚠️ Ошибка автозаморозки ноды ${r.protocol}:`, e.message));
                }
            }

            const currentPeriodUsed = Math.max(0, r.total_used_mb - r.period_start_mb);

            configs.push({
                id: r.id,
                subscription_id: r.subscription_id || 0,
                tariff_id: r.tariff_id,
                protocol: r.protocol,
                vpn_username: r.vpn_username,
                vpn_password: r.vpn_password,
                used_mb: Math.round(currentPeriodUsed * 100) / 100,
                is_blocked: isBlockedStatus,
                expires_at: r.expires_at,
                custom_note: r.custom_note || '',
                has_config: r.protocol !== 'EMPTY_SLOT'
            });
        }

        console.log("=== [ДИАГНОСТИКА: ШАГ ЧТЕНИЯ И АВТОКОНТРОЛЯ СРОКОВ] ===");
        console.log("Запрос vpn-configs выполнен для userId:", userId);
        console.log("Всего обработано слотов в памяти биллинга:", configs.length);
        console.log("========================================");
        
        res.json({ success: true, configs: configs || [] });
    } catch (err) {
        console.error("Критический сбой автоконтроля лимитов:", err);
        res.status(500).json({ success: false, error: 'Ошибка сервера.' });
    }
});

// ==========================================
// АДМИНИСТРАТИВНЫЙ БЛОК (ПРОСМОТР И УДАЛЕНИЕ НА BUN:SQLITE)
// ==========================================

// 1. АДМИН-РОУТ: ПОЛУЧЕНИЕ ВСЕХ ЮЗЕРОВ С ДЕТАЛЬНЫМИ КОНФИГАМИ И ТРАФИКОМ
app.get('/api/admin/users-with-creds', requireAdmin, async (req, res) => {
    try {
        
        const users = db.prepare('SELECT id, email, created_at FROM users ORDER BY id DESC').all();
        
        for (const user of users) {
            // Подставляем email в качестве имени, чтобы фронтенд не ругался на пустую строку
            user.username = user.email; 
            user.credentials = db.prepare('SELECT id, tariff_id, protocol, vpn_username, total_used_mb, expires_at FROM vpn_credentials WHERE user_id = ?').all(user.id);
        }
        
        res.json({ success: true, users });
    } catch (err) {
        console.error("Ошибка админ-роута users-with-creds:", err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// 2. АДМИН-РОУТ: ИЗОЛИРОВАННОЕ СЕТЕВОЕ УДАЛЕНИЕ VPN-КОНФИГУРАЦИЙ С УДАЛЕННЫХ НОД
app.post('/api/admin/config/delete', requireAdmin, async (req, res) => {
    try {
        console.log("=== [АДМИНКА СЕТЕВОЕ УДАЛЕНИЕ] ===");
        console.log("Входящие параметры из админки:", req.body);

        const { configId, vpn_username } = req.body;
        if (!configId) return res.status(400).json({ success: false, error: 'Missing configId' });

        // Вытаскиваем конфигурацию из базы данных сайта
        let cred = db.prepare('SELECT * FROM vpn_credentials WHERE id = ?').get(configId);
        
        // Страховка на случай смещения ID в SQLite
        if (!cred && vpn_username) {
            cred = { vpn_username: vpn_username, protocol: 'Hysteria2_DE' };
        }

        if (!cred) return res.status(404).json({ success: false, error: 'Конфигурация не найдена в базе сайта.' });

        console.log(`🚀 Отправляем команду удаления для лога: ${cred.vpn_username} (${cred.protocol})`);

        const axios = require('axios');
        const token = 'Here_goes_token_hash';
        const headers = { 'X-Agent-Token': token, 'Content-Type': 'application/json' };
        
        const ipVps1 = 'x.x.x.x:5000'; 
        const ipVps2 = 'y.y.y.y:5000'; 

        // СБОРКА И ОТПРАВКА ЗАПРОСОВ ПО СЕТЕВЫМ КАТЕГОРИЯМ
        
        // Категория А: Нода Cascade (VPS1) — 3X-UI протоколы
        if (cred.protocol === 'CascadeVless' || cred.protocol === 'CascadeHysteria2') {
            let targetEmail = `${cred.vpn_username}_vless`;
            if (cred.protocol === 'CascadeHysteria2') targetEmail = `${cred.vpn_username}_cascade`;
            
            await axios.post(`http://${ipVps1}/api/xui/user/delete`, { exact_email: targetEmail }, { headers, timeout: 4000 })
                .catch(e => console.error("⚠️ Сбой удаления 3X-UI на VPS1:", e.message));
        } 
        
        // Категория Б: Прямая Hysteria 2 с суффиксом _web
        else if (cred.protocol === 'Hysteria2_DE') {
            const targetEmail = `${cred.vpn_username}_web`;
            await axios.post(`http://${ipVps2}/api/xui/user/delete`, { exact_email: targetEmail }, { headers, timeout: 4000 })
                .catch(e => console.error("⚠️ Сбой удаления Hysteria на VPS2:", e.message));
        } 
        
        // Категория В: Чистое удаление AmneziaWG
        else if (cred.protocol === 'AmneziaWG20') {
            await axios.post(`http://${ipVps2}/api/awg/user/delete`, { username: cred.vpn_username }, { headers, timeout: 4000 })
                .catch(e => console.error("⚠️ Сбой удаления Amnezia на VPS2:", e.message));
        } 
        
        // Категория Г: Чистое удаление SSTP из SoftEther через сетевой Агент!
        else if (cred.protocol === 'SSTP') {
            await axios.post(`http://${ipVps2}/api/sstp/user/delete`, { username: cred.vpn_username }, { headers, timeout: 4000 })
                .catch(e => console.error("⚠️ Сбой удаления SSTP на VPS2:", e.message));
        }

        // Локальное удаление записи из SQLite базы сайта
        db.prepare('DELETE FROM vpn_credentials WHERE id = ?').run(configId);
        res.json({ success: true });
        console.log("=== [УДАЛЕНИЕ УСПЕШНО ЗАВЕРШЕНО] ===");
    } catch (err) {
        console.error("Критический сбой в роуте удаления админки:", err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// 2. Полное удаление пользователя с очисткой железа (VPS2) и Каскада (VPS1)
app.post('/api/admin/user/delete', requireAdmin, async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ success: false, error: 'Missing userId' });

    try {
        const creds = db.prepare('SELECT protocol, vpn_username FROM vpn_credentials WHERE user_id = ?').all(userId);
        const axios = require('axios');
        
        const ipVps2 = 'x.x.x.x';
        const ipVps1 = 'y.y.y.y';
        const token = 'Here_goes_token_hash';
        const headers = { 'X-Agent-Token': token, 'Content-Type': 'application/json' };

        // Цикл очистки учеток на удаленных серверах
        for (const cred of creds) {
            if (cred.protocol === 'AmneziaWG20') {
                const awgUrl = 'http://' + ipVps2 + ':5000/api/awg/user/delete';
                await axios.post(awgUrl, { username: cred.vpn_username }, { headers });
            } 
            else if (cred.protocol === 'Hysteria2_DE') {
                const xuiUrl = 'http://' + ipVps2 + ':5000/api/xui/user/delete';
                await axios.post(xuiUrl, { username: cred.vpn_username }, { headers });
            }
            else if (cred.protocol === 'SSTP') {
                const sstpUrl = 'http://' + ipVps2 + ':5000/api/sstp/user/delete';
                await axios.post(sstpUrl, { username: cred.vpn_username }, { headers });
            }
            else if (cred.protocol === 'CascadeHysteria2' || cred.protocol === 'CascadeVless') {
                const cascadeUrl = 'http://' + ipVps1 + ':5000/api/xui/user/delete';
                await axios.post(cascadeUrl, { username: cred.vpn_username }, { headers });
            }
        }

        // Атомарно стираем связи и пользователя из локальной базы сайта через bun:sqlite
        db.prepare('DELETE FROM vpn_credentials WHERE user_id = ?').run(userId);
        db.prepare('DELETE FROM users WHERE id = ?').run(userId);

        res.json({ success: true, message: 'Пользователь и его конфиги успешно удалены отовсюду!' });

    } catch (agentErr) {
        console.error('Ошибка очистки серверов:', agentErr.message);
        return res.status(500).json({ 
            success: false, 
            error: 'Не удалось зачистить конфигурации на стороне VPN нод.',
            details: agentErr.message 
        });
    }
});

// === РОУТ ДЛЯ АВТОМАТИЧЕСКОГО УДАЛЕНИЯ ТАРИФА И ВСЕХ ЕГО VPN-КЛЮЧЕЙ ОТОВСЮДУ ===
app.post('/api/user/tariff/delete', requireUserSession, async (req, res) => {
    try {
        const userId = req.user.id;
        const { subscriptionId } = req.body;
        if (!subscriptionId) {
            return res.status(400).json({ success: false, error: 'Не переданы обязательные параметры для удаления.' });
        }

        // 1. Находим все конфигурации протоколов, привязанные СТРОГО к этому цифровому слоту (subscription_id)
        const credsToRemove = db.prepare('SELECT id, protocol, vpn_username FROM vpn_credentials WHERE user_id = ? AND subscription_id = ?').all(userId, Number(subscriptionId));

        console.log(`=== [МАССОВОЕ УДАЛЕНИЕ СЛОТА ПОДПИСКИ ${subscriptionId}] ===`);
        console.log(`Найдено конфигураций для зачистки нод: ${credsToRemove.length}`);

        const axios = require('axios');
        const token = 'Here_goes_token_hash';
        const headers = { 'X-Agent-Token': token, 'Content-Type': 'application/json' };

        const ipVps1 = 'x.x.x.x:5000';
        const ipVps2 = 'y.y.y.y:5000';

        // 2. Перебираем и гарантированно зачищаем каждый протокол на удалённых серверах
        for (const cred of credsToRemove) {
            // Нода России (VPS1) — 3X-UI протоколы
            if (cred.protocol === 'CascadeVless' || cred.protocol === 'CascadeHysteria2') {
                let targetEmail = `${cred.vpn_username}_vless`;
                if (cred.protocol === 'CascadeHysteria2') targetEmail = `${cred.vpn_username}_cascade`;

                await axios.post(`http://${ipVps1}/api/xui/user/delete`, { exact_email: targetEmail }, { headers, timeout: 4000 })
                    .catch(e => console.error(`⚠️ Ошибка удаления ${cred.protocol} на VPS1:`, e.message));
            }
            // Нода Германии (VPS2) — Прямая Hysteria 2
            else if (cred.protocol === 'Hysteria2_DE') {
                const targetEmail = `${cred.vpn_username}_web`;
                await axios.post(`http://${ipVps2}/api/xui/user/delete`, { exact_email: targetEmail }, { headers, timeout: 4000 })
                    .catch(e => console.error("⚠️ Ошибка удаления Hysteria на VPS2:", e.message));
            }
            // Нода VPS2 — Изолированный роут AmneziaWG
            else if (cred.protocol === 'AmneziaWG20') {
                await axios.post(`http://${ipVps2}/api/awg/user/delete`, { username: cred.vpn_username }, { headers, timeout: 4000 })
                    .catch(e => console.error("⚠️ Ошибка удаления Amnezia на VPS2:", e.message));
            }
            // Нода VPS2 — Изолированный роут SSTP
            else if (cred.protocol === 'SSTP') {
                await axios.post(`http://${ipVps2}/api/sstp/user/delete`, { username: cred.vpn_username }, { headers, timeout: 4000 })
                    .catch(e => console.error("⚠️ Ошибка удаления SSTP на VPS2:", e.message));
            }
        }

        // 3. Атомарно вырезаем строки конфигураций из базы данных сайта SQLite
        db.prepare('DELETE FROM vpn_credentials WHERE user_id = ? AND subscription_id = ?').run(userId, Number(subscriptionId));

        console.log("=== [МАССОВОЕ УДАЛЕНИЕ ТАРИФА ЗАВЕРШЕНО] ===");
        res.json({ success: true, message: 'Тариф и все его VPN-ключи успешно удалены отовсюду!' });
    } catch (err) {
        console.error("Критическая ошибка автоочистки тарифа:", err.message);
        res.status(500).json({ success: false, error: 'Ошибка автоочистки тарифа.' });
    }
});

// === CARDLINK: СОЗДАНИЕ ЗАКАЗА И ОБРАБОТКА POSTBACK ===

// Серверный каталог цен. Клиент передаёт только идентификатор тарифа и слот.
const PLAN_PRICES = {
    '101': { amount: 299, monthly: 299, days: 30 },
    '103': { amount: 747, monthly: 249, days: 90 },
    '112': { amount: 2400, monthly: 200, days: 365 },
    '201': { amount: 400, monthly: 400, days: 30 },
    '203': { amount: 1110, monthly: 370, days: 90 },
    '212': { amount: 4080, monthly: 340, days: 365 },
    '301': { amount: 1000, monthly: 1000, days: 30 },
    '303': { amount: 2850, monthly: 950, days: 90 },
    '312': { amount: 10200, monthly: 850, days: 365 }
};

function moneyToMinorUnits(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const text = String(value).trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
    const [whole, fraction = ''] = text.split('.');
    const minor = Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
    return Number.isSafeInteger(minor) ? minor : null;
}

function resolvePaymentItem(rawItem, userId) {
    const tariffId = String(rawItem?.tariffId || '').trim();
    const subscriptionId = Number(rawItem?.subscriptionId);
    const quantity = Number(rawItem?.quantity ?? 1);

    if (!Number.isSafeInteger(subscriptionId) || subscriptionId <= 0) {
        throw new Error('Некорректный идентификатор подписки.');
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 12) {
        throw new Error('Количество должно быть от 1 до 12.');
    }

    const extraMatch = tariffId.match(/^(\d{3})-EXTRA-(50|100)$/);
    if (extraMatch) {
        const baseTariffId = extraMatch[1];
        const percent = Number(extraMatch[2]);
        const plan = PLAN_PRICES[baseTariffId];
        if (!plan) throw new Error('Неизвестный тариф дополнительного трафика.');

        const slotRows = db.prepare(`
            SELECT id, protocol FROM vpn_credentials
            WHERE user_id = ? AND tariff_id = ? AND subscription_id = ?
        `).all(userId, baseTariffId, subscriptionId);

        if (!slotRows.some((row) => row.protocol && row.protocol !== 'EMPTY_SLOT')) {
            throw new Error('Для дополнительного трафика требуется активированная подписка.');
        }

        const unitAmount = percent === 100 ? plan.monthly : Math.round(plan.monthly * 0.5);
        return {
            tariffId,
            baseTariffId,
            subscriptionId,
            quantity,
            itemType: 'EXTRA',
            extraPercent: percent,
            needsSlotReservation: false,
            unitAmountMinor: unitAmount * 100
        };
    }

    const plan = PLAN_PRICES[tariffId];
    if (!plan) throw new Error('Неизвестный тариф.');

    const slotRows = db.prepare(`
        SELECT id, tariff_id, protocol FROM vpn_credentials
        WHERE user_id = ? AND subscription_id = ?
    `).all(userId, subscriptionId);

    if (slotRows.some((row) => String(row.tariff_id) !== tariffId)) {
        throw new Error('Идентификатор слота уже занят другим тарифом.');
    }

    return {
        tariffId,
        baseTariffId: tariffId,
        subscriptionId,
        quantity,
        itemType: 'RENEWAL',
        days: plan.days,
        needsSlotReservation: slotRows.length === 0,
        unitAmountMinor: plan.amount * 100
    };
}

function cardlinkSignatureIsValid(body, apiToken) {
    const { OutSum, InvId, SignatureValue } = body || {};
    if (typeof OutSum !== 'string' || typeof InvId !== 'string' ||
        typeof SignatureValue !== 'string' || !/^[a-f0-9]{32}$/i.test(SignatureValue)) {
        return false;
    }

    const expected = crypto
        .createHash('md5')
        .update(`${OutSum}:${InvId}:${apiToken}`, 'utf8')
        .digest('hex')
        .toUpperCase();

    const received = SignatureValue.toUpperCase();
    const expectedBuffer = Buffer.from(expected, 'utf8');
    const receivedBuffer = Buffer.from(received, 'utf8');

    return expectedBuffer.length === receivedBuffer.length &&
        crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

function getNextExpiry(existingRows, daysToAdd) {
    const now = new Date();
    let base = now;

    for (const row of existingRows) {
        if (!row.expires_at || row.expires_at === 'Не активирован') continue;
        const parsed = new Date(row.expires_at);
        if (!Number.isNaN(parsed.getTime()) && parsed > base) base = parsed;
    }

    base.setUTCDate(base.getUTCDate() + daysToAdd);
    return base.toISOString().split('T')[0];
}

async function resumePaidCredentials(credentials) {
    const axios = require('axios');
    const token = process.env.VPN_AGENT_TOKEN || 'YOUR_AGENT_TOKEN_HERE';
    const headers = { 'X-Agent-Token': token, 'Content-Type': 'application/json' };
    const ipVps1 = process.env.VPS1_AGENT_HOST || 'x.x.x.x:5000';
    const ipVps2 = process.env.VPS2_AGENT_HOST || 'y.y.y.y:5000';

    const jobs = credentials
        .filter((cred) => cred.protocol && cred.protocol !== 'EMPTY_SLOT')
        .map(async (cred) => {
            let publicKey = '';
            let clientIp = '';

            if (cred.protocol === 'AmneziaWG20' && cred.vpn_password) {
                const lines = cred.vpn_password.split('\n');
                const pubLine = lines.find((line) => line.includes('PublicKey'));
                const ipLine = lines.find((line) => line.includes('Address'));
                if (pubLine) publicKey = pubLine.split('=')[1]?.trim() || '';
                if (ipLine) clientIp = ipLine.split('=')[1]?.trim().split(',')[0].trim() || '';
            }

            const targetNode = (
                cred.protocol === 'CascadeVless' ||
                cred.protocol === 'CascadeHysteria2'
            ) ? ipVps1 : ipVps2;

            try {
                const response = await axios.post(`http://${targetNode}/api/vpn/user/resume`, {
                    protocol: cred.protocol,
                    username: cred.vpn_username,
                    public_key: publicKey,
                    client_ip: clientIp
                }, { headers, timeout: 5000 });
                if (!response.data?.success) {
                    throw new Error(response.data?.error || 'Agent returned success=false');
                }
                return null;
            } catch (error) {
                const message = `${cred.protocol}/${cred.vpn_username}: ${error.message}`;
                console.error(`[CARDLINK] Не удалось разблокировать ${message}`);
                return message;
            }
        });

    const results = await Promise.all(jobs);
    return { attempted: jobs.length, failures: results.filter(Boolean) };
}

function getOrderCredentials(orderId, userId) {
    const items = db.prepare(`
        SELECT subscription_id, tariff_id, item_type
        FROM payment_order_items WHERE order_id = ? ORDER BY id
    `).all(orderId);
    const credentials = [];

    for (const item of items) {
        const baseTariffId = item.item_type === 'EXTRA'
            ? item.tariff_id.replace(/-EXTRA-(50|100)$/, '')
            : item.tariff_id;
        const rows = db.prepare(`
            SELECT protocol, vpn_username, vpn_password
            FROM vpn_credentials
            WHERE user_id = ? AND tariff_id = ? AND subscription_id = ?
        `).all(userId, baseTariffId, item.subscription_id);
        credentials.push(...rows.filter((row) => row.protocol && row.protocol !== 'EMPTY_SLOT'));
    }
    return credentials;
}

// Создание платежа. Совместимость: принимает items[]; также поддерживает одиночные tariffId/subscriptionId.
app.post('/api/payment/create', requireUserSession, async (req, res) => {
    let orderId = null;
    try {
        const userId = req.user.id;
        const apiToken = process.env.CARDLINK_API_TOKEN;
        const shopId = process.env.CARDLINK_SHOP_ID;

        if (!apiToken || !shopId) {
            return res.status(503).json({
                success: false,
                code: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
                error: 'Платёжный шлюз не настроен на сервере.'
            });
        }

        const rawItems = Array.isArray(req.body?.items)
            ? req.body.items
            : [{ tariffId: req.body?.tariffId, subscriptionId: req.body?.subscriptionId, quantity: 1 }];

        if (rawItems.length < 1 || rawItems.length > 20) {
            return res.status(400).json({ success: false, error: 'Заказ должен содержать от 1 до 20 позиций.' });
        }

        const items = rawItems.map((item) => resolvePaymentItem(item, userId));
        const duplicateKeys = new Set();
        for (const item of items) {
            const key = `${item.subscriptionId}:${item.tariffId}`;
            if (duplicateKeys.has(key)) {
                return res.status(400).json({ success: false, error: 'В заказе обнаружена повторяющаяся позиция.' });
            }
            duplicateKeys.add(key);
        }

        const amountMinor = items.reduce(
            (sum, item) => sum + item.unitAmountMinor * item.quantity,
            0
        );
        if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
            return res.status(400).json({ success: false, error: 'Некорректная сумма заказа.' });
        }

        orderId = `ord_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
        const orderInsert = db.prepare(`
            INSERT INTO payment_orders (order_id, user_id, amount_minor, currency, status)
            VALUES (?, ?, ?, 'RUB', 'CREATING')
        `);
        const itemInsert = db.prepare(`
            INSERT INTO payment_order_items
            (order_id, subscription_id, tariff_id, item_type, quantity, unit_amount_minor)
            VALUES (?, ?, ?, ?, ?, ?)
        `);
        const reserveSlot = db.prepare(`
            INSERT INTO vpn_credentials
                (user_id, subscription_id, tariff_id, protocol, vpn_username, vpn_password, expires_at)
            VALUES (?, ?, ?, 'EMPTY_SLOT', 'not_activated', 'not_activated', 'Не активирован')
        `);

        // Резервирование новых слотов и фиксация заказа выполняются одной транзакцией.
        // Повторный запрос не может занять чужой слот: поиск и проверка выше ограничены user_id.
        db.transaction(() => {
            orderInsert.run(orderId, userId, amountMinor);
            for (const item of items) {
                if (item.needsSlotReservation) {
                    const existing = db.prepare(`
                        SELECT id, tariff_id FROM vpn_credentials
                        WHERE user_id = ? AND subscription_id = ?
                    `).all(userId, item.subscriptionId);
                    if (existing.length && existing.some((row) => String(row.tariff_id) !== item.baseTariffId)) {
                        throw new Error('Идентификатор слота уже занят другим тарифом.');
                    }
                    if (!existing.length) {
                        reserveSlot.run(userId, item.subscriptionId, item.baseTariffId);
                    }
                }
                itemInsert.run(
                    orderId,
                    item.subscriptionId,
                    item.tariffId,
                    item.itemType,
                    item.quantity,
                    item.unitAmountMinor
                );
            }
        })();

        const amount = (amountMinor / 100).toFixed(2);
        const payload = new URLSearchParams({
            shop_id: shopId,
            amount,
            order_id: orderId,
            description: `Anonimium VPN order ${orderId}`,
            type: 'normal',
            currency_in: 'RUB',
            custom: orderId,
            payer_pays_commission: '1'
        });

        const cardlinkResponse = await fetch('https://cardlink.link/api/v1/bill/create', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${apiToken}`,
                'Content-Type': 'application/x-www-form-urlencoded',
                Accept: 'application/json'
            },
            body: payload
        });

        const cardlinkData = await cardlinkResponse.json().catch(() => null);
        const isSuccess = cardlinkResponse.ok &&
            (cardlinkData?.success === true || cardlinkData?.success === 'true');
        const paymentUrl = cardlinkData?.link_page_url || cardlinkData?.link_url;
        let safePaymentUrl = null;
        if (typeof paymentUrl === 'string') {
            try {
                const parsedPaymentUrl = new URL(paymentUrl);
                if (parsedPaymentUrl.protocol === 'https:' &&
                    (parsedPaymentUrl.hostname === 'cardlink.link' || parsedPaymentUrl.hostname.endsWith('.cardlink.link'))) {
                    safePaymentUrl = parsedPaymentUrl.toString();
                }
            } catch (_) {
                safePaymentUrl = null;
            }
        }

        if (!isSuccess || !safePaymentUrl) {
            db.prepare("UPDATE payment_orders SET status = 'CREATE_FAILED' WHERE order_id = ? AND status = 'CREATING'")
                .run(orderId);
            console.error('[CARDLINK CREATE ERROR]', cardlinkData);
            return res.status(502).json({
                success: false,
                error: cardlinkData?.message || 'Cardlink не смог создать платёжную ссылку.'
            });
        }

        db.prepare("UPDATE payment_orders SET status = 'PENDING' WHERE order_id = ? AND status = 'CREATING'")
            .run(orderId);

        console.log(`[CARDLINK] Создан заказ ${orderId}, сумма ${(amountMinor / 100).toFixed(2)} RUB`);
        return res.json({ success: true, url: safePaymentUrl, orderId });
    } catch (error) {
        if (orderId) {
            db.prepare("UPDATE payment_orders SET status = 'CREATE_FAILED' WHERE order_id = ? AND status = 'CREATING'")
                .run(orderId);
        }
        console.error('[CARDLINK CREATE ERROR]', error.message);
        return res.status(502).json({ success: false, error: error.message || 'Не удалось создать платёж.' });
    }
});

// Cardlink Postback: подпись и параметры проверяются до любых изменений пользовательских данных.
app.post('/api/payment/callback', async (req, res) => {
    try {
        const apiToken = process.env.CARDLINK_API_TOKEN;
        if (!apiToken) {
            console.error('[CARDLINK] CARDLINK_API_TOKEN is not configured.');
            return res.status(503).send('Payment gateway is not configured');
        }

        const { Status, InvId, OutSum, Commission, CurrencyIn, TrsId } = req.body || {};
        if (!cardlinkSignatureIsValid(req.body, apiToken)) {
            console.warn('[CARDLINK] Invalid callback signature.');
            return res.status(403).send('Invalid signature');
        }

        if (typeof InvId !== 'string' || !InvId || typeof TrsId !== 'string' || !TrsId ||
            !['SUCCESS', 'FAIL', 'UNDERPAID', 'OVERPAID'].includes(Status)) {
            return res.status(400).send('Missing or invalid callback fields');
        }

        const order = db.prepare(`
            SELECT order_id, user_id, amount_minor, currency, status, trs_id
            FROM payment_orders WHERE order_id = ?
        `).get(InvId);

        if (!order) {
            console.warn(`[CARDLINK] Unknown order id: ${InvId}`);
            return res.status(404).send('Unknown order');
        }

        const callbackAmountMinor = moneyToMinorUnits(OutSum);
        const commissionMinor = moneyToMinorUnits(Commission);
        // При payer_pays_commission=1 Cardlink включает комиссию в OutSum.
        // Сверяем чистую сумму заказа: OutSum - Commission === amount_minor.
        if (callbackAmountMinor === null || commissionMinor === null ||
            callbackAmountMinor < commissionMinor ||
            callbackAmountMinor - commissionMinor !== order.amount_minor ||
            CurrencyIn !== order.currency) {
            db.prepare("UPDATE payment_orders SET status = 'REVIEW' WHERE order_id = ? AND status IN ('PENDING','CREATING')")
                .run(InvId);
            console.error(`[CARDLINK] Amount/currency mismatch for ${InvId}.`);
            return res.status(400).send('Amount or currency mismatch');
        }

        if (Status !== 'SUCCESS') {
            const nextStatus = Status === 'FAIL' ? 'FAILED' : 'REVIEW';
            db.prepare(`
                UPDATE payment_orders SET status = ?
                WHERE order_id = ? AND status IN ('PENDING','CREATING')
            `).run(nextStatus, InvId);
            return res.status(200).send('OK');
        }

        // Повторная доставка уже обработанного callback не начисляет услугу повторно,
        // но повторяет команды разблокировки, если предыдущая попытка не дошла до VPN-нод.
        if (order.status === 'PAID') {
            if (order.trs_id && order.trs_id !== TrsId) {
                return res.status(409).send('Order already paid with another transaction');
            }
            const retryResult = await resumePaidCredentials(getOrderCredentials(InvId, order.user_id));
            if (retryResult.failures.length) {
                return res.status(503).send('Payment recorded; VPN node fulfillment is pending retry');
            }
            return res.status(200).send('OK');
        }

        if (!['PENDING', 'FAILED', 'REVIEW'].includes(order.status)) {
            return res.status(409).send('Order is not payable');
        }

        const items = db.prepare(`
            SELECT subscription_id, tariff_id, item_type, quantity, unit_amount_minor
            FROM payment_order_items WHERE order_id = ? ORDER BY id
        `).all(InvId);

        if (!items.length) return res.status(409).send('Order has no items');

        const duplicateTransaction = db.prepare(`
            SELECT order_id FROM payment_orders WHERE trs_id = ? AND order_id <> ? LIMIT 1
        `).get(TrsId, InvId);
        if (duplicateTransaction) {
            return res.status(409).send('Transaction is already linked to another order');
        }

        const markOrderProcessing = db.prepare(`
            UPDATE payment_orders
            SET status = 'PROCESSING', trs_id = ?
            WHERE order_id = ? AND status IN ('PENDING', 'FAILED', 'REVIEW')
        `);

        const fulfill = db.transaction(() => {
            const update = markOrderProcessing.run(TrsId, InvId);
            if (update.changes !== 1) throw new Error('Order was already processed.');

            for (const item of items) {
                const baseTariffId = item.item_type === 'EXTRA'
                    ? item.tariff_id.replace(/-EXTRA-(50|100)$/, '')
                    : item.tariff_id;

                const rows = db.prepare(`
                    SELECT id, protocol, vpn_username, vpn_password, total_used_mb,
                           period_start_mb, expires_at
                    FROM vpn_credentials
                    WHERE user_id = ? AND tariff_id = ? AND subscription_id = ?
                `).all(order.user_id, baseTariffId, item.subscription_id);

                if (!rows.length) {
                    throw new Error(`Subscription slot missing for order ${InvId}.`);
                }

                if (item.item_type === 'EXTRA') {
                    const match = item.tariff_id.match(/-EXTRA-(50|100)$/);
                    if (!match) throw new Error('Invalid extra traffic item.');
                    const plan = PLAN_PRICES[baseTariffId];
                    if (!plan) throw new Error('Unknown base plan.');
                    const percent = Number(match[1]);
                    const packetSizeMb = baseTariffId.startsWith('1')
                        ? 60 * 1024
                        : baseTariffId.startsWith('2') ? 350 * 1024 : 700 * 1024;
                    const addedMb = (percent === 100 ? packetSizeMb : Math.round(packetSizeMb * 0.5)) * item.quantity;

                    db.prepare(`
                        UPDATE vpn_credentials
                        SET period_start_mb = period_start_mb - ?, is_blocked = 0
                        WHERE user_id = ? AND tariff_id = ? AND subscription_id = ?
                    `).run(addedMb, order.user_id, baseTariffId, item.subscription_id);
                } else {
                    const plan = PLAN_PRICES[item.tariff_id];
                    if (!plan) throw new Error('Unknown renewal plan.');
                    const nextExpiry = getNextExpiry(rows, plan.days * item.quantity);

                    db.prepare(`
                        UPDATE vpn_credentials
                        SET is_blocked = 0, period_start_mb = total_used_mb, expires_at = ?
                        WHERE user_id = ? AND tariff_id = ? AND subscription_id = ?
                    `).run(nextExpiry, order.user_id, baseTariffId, item.subscription_id);
                }

            }

            db.prepare(`
                UPDATE payment_orders
                SET status = 'PAID', paid_at = CURRENT_TIMESTAMP
                WHERE order_id = ? AND status = 'PROCESSING'
            `).run(InvId);
        });

        fulfill.immediate();

        // Внешние команды выполняются после фиксации платежа в SQLite.
        // При сбое возвращаем 503: Cardlink повторит Postback, а ветка PAID выше
        // повторит только команды разблокировки, не начисляя оплату второй раз.
        const resumeResult = await resumePaidCredentials(getOrderCredentials(InvId, order.user_id));
        if (resumeResult.failures.length) {
            console.error(`[CARDLINK] Order ${InvId} paid, but ${resumeResult.failures.length} node action(s) need retry.`);
            return res.status(503).send('Payment recorded; VPN node fulfillment is pending retry');
        }

        console.log(`[CARDLINK] Order ${InvId} paid; transaction ${TrsId}; user ${order.user_id}.`);
        return res.status(200).send('OK');
    } catch (error) {
        console.error('[CARDLINK CALLBACK ERROR]', error.message);
        return res.status(500).send('Callback processing failed');
    }
});

// === РОУТ СОХРАНЕНИЯ КОММЕНТАРИЯ СТРОГО ПО ЦИФРОВОМУ ID ТАРИФА ===
app.post('/api/user/vpn-config/update-note', requireUserSession, async (req, res) => {
    console.log("=== [ДИАГНОСТИКА: ШАГ ЗАПИСИ ЗАМЕТКИ] ===");
    console.log("Запрос сохранения заметки. subscriptionId:", req.body.subscriptionId);
    try {
        const userId = req.user.id;
        const { subscriptionId, note } = req.body;
        
        // Обновляем заметку строго для конкретной покупки по её subscription_id
        const result = db.prepare("UPDATE vpn_credentials SET custom_note = ? WHERE user_id = ? AND subscription_id = ?").run(note || '', userId, Number(subscriptionId));
        
        console.log("Результат операции UPDATE в SQLite -> изменено строк:", result.changes);
        res.json({ success: true });
    } catch (err) {
        console.error("Ошибка записи заметки:", err.message);
        res.status(500).json({ success: false });
    }
});
// === РОУТ ДЛЯ РЕЗЕРВИРОВАНИЯ ТАРИФНОГО СЛОТА В БАЗЕ (ЗАЩИТА ОТ ПОТЕРЬ ПРИ F5) ===
app.post('/api/user/subscription/reserve', requireUserSession, async (req, res) => {
    try {
        const userId = req.user.id;
        const { tariffId, subscriptionId } = req.body;
        if (!subscriptionId || !tariffId) {
            return res.status(400).json({ success: false, error: 'Не все параметры переданы.' });
        }

        // Проверяем, нет ли уже такого слота, чтобы не дублировать
        const existing = db.prepare('SELECT id FROM vpn_credentials WHERE user_id = ? AND subscription_id = ?').get(userId, Number(subscriptionId));
        
        if (!existing) {
            // Записываем пустой технический маркер слота. Слот официально закреплен за юзером в SQLite!
            db.prepare(`
                INSERT INTO vpn_credentials (user_id, subscription_id, tariff_id, protocol, vpn_username, vpn_password, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(userId, Number(subscriptionId), String(tariffId), 'EMPTY_SLOT', 'not_activated', 'not_activated', 'Не активирован');
        }

        res.json({ success: true });
    } catch (err) {
        console.error("Ошибка резервирования слота:", err.message);
        res.status(500).json({ success: false });
    }
});

// =========================================================================
// АВТОНОМНЫЙ ДЕМОН-ПЛАНИРОВЩИК: ОЧИСТКА ПРОСРОЧЕННЫХ КЛЮЧЕЙ КАЖДЫЕ 10 МИНУТ
// =========================================================================
function runAutoblockDaemon() {
    try {
        const todayStr = new Date().toISOString().split('T')[0]; // ГГГГ-ММ-ДД
        
        // Находим ВСЕ активные (is_blocked = 0) записи в СУБД, у которых дата окончания в прошлом
        const expiredRecords = db.prepare(`
            SELECT id, user_id, subscription_id, protocol, vpn_username, vpn_password, expires_at 
            FROM vpn_credentials 
            WHERE is_blocked = 0 AND expires_at IS NOT NULL AND expires_at != 'Не активирован' AND expires_at < ?
        `).all(todayStr);

        if (expiredRecords.length === 0) return;

        console.log(`⏰ [CRON ДЕМОН] Обнаружено просроченных слотов для блокировки: ${expiredRecords.length}`);

        const axios = require('axios');
        const token = 'Here_goes_token_hash';
        const headers = { 'X-Agent-Token': token, 'Content-Type': 'application/json' };
        
        const ipVps1 = 'x.x.x.x:5000'; 
        const ipVps2 = 'y.y.y.y:5000'; 

        for (const r of expiredRecords) {
            console.log(`[CRON АВТОБЛОК] Юзер ${r.user_id}, слот ${r.subscription_id}, протокол ${r.protocol} просрочен (${r.expires_at}). Отключаем...`);

            // 1. Блокируем запись локально в базе сайта
            db.prepare('UPDATE vpn_credentials SET is_blocked = 1 WHERE id = ?').run(r.id);

            // 2. Вычисляем AmneziaWG ключи
            let pubKey = '';
            if (r.protocol === 'AmneziaWG20' && r.vpn_password) {
                const lines = r.vpn_password.split('\n');
                const pubLine = lines.find(l => l.includes('PublicKey'));
                if (pubLine) pubKey = pubLine.split('=')[1].trim();
            }

            // 3. Отправляем команду suspend на нужный сервер
            const targetNode = (r.protocol === 'CascadeVless' || r.protocol === 'CascadeHysteria2') ? ipVps1 : ipVps2;
            
            axios.post(`http://${targetNode}/api/vpn/user/suspend`, {
                protocol: r.protocol,
                username: r.vpn_username,
                public_key: pubKey
            }, { headers, timeout: 4000 })
            .catch(e => console.error(`⚠️ [CRON] Сбой отправки suspend для ${r.vpn_username}:`, e.message));
        }
    } catch (err) {
        console.error("⚠️ Критическая ошибка в работе фонового демона блокировок:", err.message);
    }
}

// Запускаем проверку базы данных СРАЗУ при старте сервера
runAutoblockDaemon();

// И настраиваем цикличный повтор каждые 10 минут (10 * 60 * 1000 миллисекунд)
setInterval(runAutoblockDaemon, 60 * 60 * 1000);
// =========================================================================

// =========================================================================
// ✉️ ЕЖЕДНЕВНЫЙ ПЛАНИРОВЩИК НАПОМИНАНИЙ ОБ ОКОНЧАНИИ ТАРИФОВ И ТРИАЛОВ
// =========================================================================
async function runEmailNotificationDaemon() {
    try {
        // Берем текущий день в формате ГГГГ-ММ-ДД для сравнения строк
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];

        // 1. Считаем дату, которая наступит ровно через 1 день (для триалов)
        const tomorrow = new Date(Date.now() + 1 * 24 * 60 * 60 * 1000);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        // 2. Считаем дату, которая наступит ровно через 2 дня (для коммерческих тарифов)
        const inTwoDays = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
        const inTwoDaysStr = inTwoDays.toISOString().split('T')[0];

        console.log(`✉️ [CRON EMAIL] Запуск проверки уведомлений. Ищем триалы на ${tomorrowStr} и тарифы на ${inTwoDaysStr}`);

        // Вытаскиваем все активные подписки вместе со временем регистрации пользователя
        const records = db.prepare(`
            SELECT vc.*, u.email, u.created_at as user_created_at
            FROM vpn_credentials vc
            JOIN users u ON vc.user_id = u.id
            WHERE vc.is_blocked = 0 
              AND vc.expires_at IS NOT NULL 
              AND vc.expires_at != 'Не активирован'
        `).all();

        for (const r of records) {
            let expireStr = String(r.expires_at).trim();
            
            // Если дата в базе вдруг записана в формате ДД.ММ.ГГГГ, приводим к ISO ГГГГ-ММ-ДД для сравнения
            if (expireStr.includes('.')) {
                const parts = expireStr.split('.');
                if (parts.length === 3) {
                    expireStr = `${parts[2]}-${parts[1]}-${parts[0]}`;
                }
            }

            // Вычисляем, триальный ли это тариф по 7-дневному окну от регистрации
            const regTime = new Date(r.user_created_at).getTime();
            const expireTime = new Date(expireStr).getTime();
            const isTrial = !isNaN(regTime) && !isNaN(expireTime) && ((expireTime - regTime) / (1000 * 60 * 60 * 24) <= 8);

            let shouldNotify = false;
            let subject = '';
            let htmlBody = '';

            // Условие А: Если это ТРИАЛ и до его конца остался ровно 1 день
            if (isTrial && expireStr === tomorrowStr) {
                shouldNotify = true;
                subject = '🔒 Ваш бесплатный триал заканчивается завтра!';
                htmlBody = `
                    <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6; color: #333;">
                        <h2 style="color: #4F46E5;">Ваш тестовый период истекает</h2>
                        <p>Здравствуйте!</p>
                        <p>Срок действия вашего бесплатного 7-дневного триал-периода для VPN-подключения заканчивается завтра (<b>${r.expires_at}</b>).</p>
                        <p>Чтобы не потерять доступ к безопасному и быстрому интернету на ваших устройствах, пожалуйста, перейдите в личный кабинет во вкладку <b>«Тарифы»</b> и выберите подходящий пакет.</p>
                        <hr style="border: none; border-top: 1px border #eee; margin: 20px 0;" />
                        <p style="font-size: 11px; color: #999;">С уважением, команда Company VPN.</p>
                    </div>
                `;
            } 
            // Условие Б: Если это ОПЛАЧЕННЫЙ ТАРИФ и до конца осталось ровно 2 дня
            else if (!isTrial && expireStr === inTwoDaysStr) {
                shouldNotify = true;
                subject = '💳 Напоминание об окончании подписки';
                htmlBody = `
                    <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6; color: #333;">
                        <h2 style="color: #059669;">Продление подписки</h2>
                        <p>Здравствуйте!</p>
                        <p>Напоминаем, что срок действия вашей оплаченной подписки заканчивается через 2 дня (<b>${r.expires_at}</b>).</p>
                        <p>Чтобы лимиты трафика обновились вовремя, а ключи на смартфонах и ноутбуках не заблокировались, вы можете досрочно продлить слот устройства во вкладке <b>«Оплата»</b> вашего личного кабинета.</p>
                        <hr style="border: none; border-top: 1px border #eee; margin: 20px 0;" />
                        <p style="font-size: 11px; color: #999;">Вы получаете это письмо, так как включена подписочная модель обслуживания.</p>
                    </div>
                `;
            }

            // Если дата совпала — отправляем триггерное письмо через Nodemailer транспорт Brevo
            if (shouldNotify) {
                console.log(`✉️ [EMAIL SENT] Отправляем уведомление для ${r.email}. Тип: ${isTrial ? 'Триал' : 'Тариф'}, Дата окончания: ${r.expires_at}`);
                
                await transporter.sendMail({
                    from: '"Company" <noreply@company.com>',
                    to: r.email,
                    subject: subject,
                    text: subject,
                    html: htmlBody
                }).catch(mailErr => console.error(`❌ Ошибка Nodemailer Brevo для ${r.email}:`, mailErr.message));
            }
        }
    } catch (err) {
        console.error("❌ Ошибка фонового планировщика email-уведомлений:", err.message);
    }
}

// Запуск проверки подписок каждый день в 13:00 (раз в 24 часа)
setInterval(() => {
    const hours = new Date().getHours();
    if (hours === 13) {
        runEmailNotificationDaemon();
    }
}, 60 * 60 * 1000); // Опрос триггера времени раз в час
// =========================================================================

app.listen(4000, () => console.log('Auth микросервис запущен на порту 4000'));
