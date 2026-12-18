const express = require('express');
const path = require('path');
const axios = require('axios');
const fs = require('fs');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1. НАСТРОЙКИ СВЯЗИ С VPN-НОДОЙ (VPS-1)
const XUI_URL = 'http://x.x.x.x:5022';
const USERNAME = '****';
const PASSWORD = '****';

// Legacy endpoint /api/add-vpn-user removed: no callers exist in the project.
// VPN client provisioning is handled by the authenticated control-plane API.

// ПРОКСИ ДЛЯ АДМИНКИ (Пересылает заголовки и токены на порт 4000)
app.use('/api/admin', async (req, res) => {
    try {
        const targetUrl = `http://localhost:4000${req.originalUrl}`;
        const method = req.method.toLowerCase();

        const response = await axios({
            method: method,
            url: targetUrl,
            data: req.body,
            params: req.query,
            // Передаём HttpOnly session cookie в auth-сервис.
            // Проверка сессии и административных полномочий выполняется там.
            headers: {
                cookie: req.headers.cookie || ''
            },
            validateStatus: () => true,
        });

        res.status(response.status).json(response.data);
    } catch (error) {
        console.error('Admin Proxy Error:', error);
        res.status(500).json({ success: false, error: 'Admin Proxy Error' });
    }
});

// ПРОКСИ ДЛЯ КУК И РЕГИСТРАЦИИ (Микросервис авторизации)
app.use('/api/auth', async (req, res) => {
    try {
        const targetUrl = `http://localhost:4000${req.originalUrl}`;
        const method = req.method.toLowerCase();

        const response = await axios({
            method: method,
            url: targetUrl,
            data: req.body,
            params: req.query,
            headers: { cookie: req.headers.cookie || '' },
            validateStatus: () => true,
        });

        if (response.headers['set-cookie']) {
            res.setHeader('Set-Cookie', response.headers['set-cookie']);
        }

        if (response.status === 302 || response.status === 301) {
            return res.redirect(response.headers.location);
        }

        res.status(response.status).json(response.data);
    } catch (error) {
        res.status(500).json({ success: false, error: 'Auth Proxy Error' });
    }
});

// ПРОКСИ ДЛЯ ПЛАТЕЖНЫХ ENDPOINTS (создание платежа и callback провайдера)
app.use('/api/payment', async (req, res) => {
    try {
        const targetUrl = `http://localhost:4000${req.originalUrl}`;
        const response = await axios({
            method: req.method.toLowerCase(),
            url: targetUrl,
            data: req.body,
            params: req.query,
            headers: { cookie: req.headers.cookie || '' },
            validateStatus: () => true,
        });
        res.status(response.status).json(response.data);
    } catch (error) {
        res.status(500).json({ success: false, error: 'Payment API Proxy Error' });
    }
});

// ПРОКСИ ДЛЯ ПОЛЬЗОВАТЕЛЬСКИХ API ЛИЧНОГО КАБИНЕТА
app.use('/api/user', async (req, res) => {
    try {
        const targetUrl = `http://localhost:4000${req.originalUrl}`;
        const response = await axios({
            method: req.method.toLowerCase(),
            url: targetUrl,
            data: req.body,
            params: req.query,
            headers: { cookie: req.headers.cookie || '' },
            validateStatus: () => true,
        });
        res.status(response.status).json(response.data);
    } catch (error) {
        res.status(500).json({ success: false, error: 'User API Proxy Error' });
    }
});

// ПРОКСИ ДЛЯ ГЕНЕРАЦИИ И АКТИВАЦИИ КОНФИГУРАЦИЙ VPN
app.use('/api/vpn', async (req, res) => {
    try {
        const targetUrl = `http://localhost:4000${req.originalUrl}`;
        const method = req.method.toLowerCase();

        const response = await axios({
            method: method,
            url: targetUrl,
            data: req.body,
            params: req.query,
            headers: { cookie: req.headers.cookie || '' },
            validateStatus: () => true,
        });

        res.status(response.status).json(response.data);
    } catch (error) {
        res.status(500).json({ success: false, error: 'VPN Proxy Error' });
    }
});

// 2. ДИНАМИЧЕСКИЙ ИМПОРТ СЕРВЕРА СБОРКИ (SSR ТАНСТЭКА)
app.all('*any', async (req, res) => {
    try {
        const serverDir = path.join(__dirname, 'dist/server');

        const files = fs.readdirSync(serverDir);
        const serverFile = files.find(f => f.startsWith('server') && f.endsWith('.js'));

        if (!serverFile) {
            return res.status(500).send('Файл сборки сервера не найден. Запустите npm run build.');
        }

        const ssrHandlerPath = path.join(serverDir, serverFile);

        const cacheKey = require.resolve(ssrHandlerPath);
        delete require.cache[cacheKey];

        const ssrServer = require(ssrHandlerPath);
        const handler = ssrServer.default || ssrServer;

        const protocol = req.encrypted ? 'https' : 'http';
        const fullUrl = `${protocol}://${req.get('host')}${req.originalUrl}`;

        const webRequest = new Request(fullUrl, {
            method: req.method,
            headers: req.headers,
            body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined
        });

        const webResponse = await handler.fetch(webRequest);
        const responseBody = await webResponse.text();

        res.status(webResponse.status);
        webResponse.headers.forEach((value, key) => res.setHeader(key, value));
        res.send(responseBody);
    } catch (error) {
        console.error('SSR Execution Error:', error);
        res.status(500).send('Ошибка выполнения серверного рендеринга страницы.');
    }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`SSR Server running on port ${PORT}`));
