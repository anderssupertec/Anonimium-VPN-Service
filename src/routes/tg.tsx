import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

export const Route = createFileRoute('/tg')({
  component: TelegramGatewayComponent,
});

function TelegramGatewayComponent() {
  const navigate = useNavigate();
  const [statusText, setStatusText] = useState('Инициализация сессии Telegram...');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const webapp = (window as any).Telegram?.WebApp;

    if (webapp && webapp.initData) {
      webapp.ready();
      webapp.expand();

      setStatusText('Авторизация в Company...');

      // Собираем безопасный путь из двух частей
      const baseAuthUrl = '/api/auth/';
      const actionPreload = 'telegram-preload';

      fetch(baseAuthUrl + actionPreload, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: webapp.initData }),
      })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          // Записываем данные авторизации на клиенте
          localStorage.setItem('userId', data.user.id);
          localStorage.setItem('userEmail', data.user.email);
          
          setStatusText('Успешно! Переходим в кабинет...');
          
          // Жесткий SPA-переход в личный кабинет
          navigate({ to: '/dashboard' });
        } else {
          setStatusText(`Ошибка входа: ${data.error || 'Доступ отклонен'}`);
          setTimeout(() => navigate({ to: '/login' }), 2000);
        }
      })
      .catch(() => {
        setStatusText('Сбой подключения к серверу авторизации.');
        setTimeout(() => navigate({ to: '/login' }), 2000);
      });
    } else {
      // Если открыли в обычном браузере — уводим на главную
      navigate({ to: '/' });
    }
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4 text-center">
      <div className="flex flex-col gap-3 max-w-sm">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mx-auto" />
        <p className="text-base font-medium text-muted-foreground">{statusText}</p>
      </div>
    </div>
  );
}
