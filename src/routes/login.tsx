import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'; 
import { useState, useEffect } from 'react'; 
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute('/login')({
  component: LoginComponent,
});

function LoginComponent() {
  const navigate = useNavigate(); 
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // === АВТОМАТИЧЕСКИЙ ВХОД ИЗ TELEGRAM МИНУЯ ФОРМУ ===
  useEffect(() => {
    const webapp = (window as any).Telegram?.WebApp;

    if (webapp && webapp.initData) {
      webapp.ready();
      webapp.expand(); // Плавно раскрываем шторку на максимум

      setLoading(true);

      // Собираем эндпоинт из двух частей, чтобы защитить адрес от сбоев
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
          // Сохраняем сессию точно так же, как при ручном вводе
          localStorage.setItem('userId', data.user.id);
          localStorage.setItem('userEmail', data.user.email);
          
          // Мгновенно перенаправляем в личный кабинет!
          navigate({ to: '/dashboard' });
        } else {
          setError(data.error || 'Ошибка автоматической авторизации Telegram');
          setLoading(false);
        }
      })
      .catch(() => {
        setError('Ошибка связи с сервером Telegram авторизации.');
        setLoading(false);
      });
    }
  }, [navigate]);
  // =========================================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem('userId', data.user.id);
        localStorage.setItem('userEmail', data.user.email);
        navigate({ to: '/dashboard' });
      } else {
        setError(data.error || 'Неверный логин или пароль');
      }
    } catch (err) {
      setError('Ошибка подключения к server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden px-4">
      <div className="absolute inset-0 bg-[image:var(--gradient-primary)] opacity-5 blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md p-8 bg-card border border-border rounded-xl shadow-[var(--shadow-elegant)] relative z-10">
        <h2 className="text-2xl font-bold text-center text-foreground tracking-tight">Вход в личный кабинет</h2>
        <p className="text-sm text-center text-muted-foreground mt-2 mb-6">
          {loading ? 'Проверяем аккаунт Telegram...' : 'Введите ваши данные для доступа в личный кабинет'}
        </p>

        {/* Скрываем или блокируем форму, если в фоне идет автологин через мессенджер */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Email</label>
            <input
              type="email"
              required
              disabled={loading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Пароль</label>
            <input
              type="password"
              required
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-destructive text-center mt-1">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={loading}
            variant="outline"
            size="lg"
            className="w-full mt-2 border-input bg-background hover:bg-accent transition-colors font-medium h-11 flex items-center justify-center gap-1"
          >
            {loading ? 'Вход...' : 'Войти'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-sm text-center text-muted-foreground mt-6">
          Ещё нет учетной записи?{" "}
          <Link to="/register" className="text-foreground font-semibold hover:underline">
            Зарегистрироваться
          </Link>
        </p>
      </div>
    </div>
  );
}
