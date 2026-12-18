const { Bot } = require("grammy");
require('dotenv').config();

// Инициализируем бота. Токен автоматически берется из .env
const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN);

// Обработка команды /start
// Обработка команды /start с отправкой логотипа
bot.command("start", async (ctx) => {
    const firstName = ctx.from.first_name || "пользователь";

    // Ссылки для Mini App
    const siteDomain = "https://company.com";
    const dashboardPath = "/dashboard"; 

    // Ссылка на логотип
    const logoUrl = "https://company.com"; 

    try {
        // 1. Устанавливаем НАПРАВЛЕННУЮ ПОСТОЯННУЮ КНОПКУ МЕНЮ для бота
        await ctx.api.setChatMenuButton({
            chat_id: ctx.chat.id,
            menu_button: {
                type: "web_app",
                text: "🚀 Личный Кабинет",
                web_app: { url: siteDomain + dashboardPath }
            }
        });

        // 2. Отправляем ЛОГОТИП вместе с приветственным текстом в качестве подписи (caption)
        await ctx.replyWithPhoto(logoUrl, {
            caption: 
                `👋 Приветствуем Вас в Company VPN, ${firstName}!\n\n` +
                `Мы обеспечиваем стабильный доступ к вашим любимым сервисам без ограничений.\n\n` +
                `🎁 Вам доступен бесплатный тестовый период на 7 дней!\n\n` +
                `Для управления подписками нажмите на синюю кнопку «🚀 Личный Кабинет» в левом нижнем углу чата.`,
            reply_markup: {
                // Дополнительно дублируем кнопку под картинкой для удобства
                inline_keyboard: [
                    [{ text: "🚀 Войти в Личный Кабинет", web_app: { url: siteDomain + dashboardPath } }]
                ]
            }
        });

    } catch (error) {
        console.error("Ошибка выполнения команды start с фото:", error);
        
        // Запасной вариант: если картинка не загрузится, бот отправит просто текст
        try {
            await ctx.reply(`👋 Приветствуем Вас в Company VPN, ${firstName}!`);
        } catch (e) {
            console.error(e);
        }
    }
});

// Запуск бота
bot.start();
console.log("Бот-приветствие успешно запущен!");
