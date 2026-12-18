import { useState, useEffect } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Button } from "@/components/ui/button";
import { ArrowRight, RefreshCw } from "lucide-react";

import {
  UserAgreementModal,
  PrivacyPolicyModal,
  RefundPolicyModal
} from "@/components/landing/LegalModals";

export const Route = createFileRoute('/register')({
  component: RegisterComponent,
});

function RegisterComponent() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visitorId, setVisitorId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  const [requireCode, setRequireCode] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [resendLoading, setResendLoading] = useState(false);

  useEffect(() => {
    const loadFingerprint = async () => {
      try {
        if (!(window as any).FingerprintJS) {
          const script = document.createElement('script');
          script.src = 'https://openfpcdn.io';
          script.async = true;
          document.head.appendChild(script);

          script.onload = async () => {
            const fp = await (window as any).FingerprintJS.load();
            const result = await fp.get();
            setVisitorId(result.visitorId);
          };
        } else {
          const fp = await (window as any).FingerprintJS.load();
          const result = await fp.get();
          setVisitorId(result.visitorId);
        }
      } catch (e) {
        console.error("Ошибка инициализации отпечатка браузера:", e);
      }
    };
    loadFingerprint();
  }, []);

  // Шаг 1: Первичная отправка Email и пароля на бэкенд
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, visitorId }),
      });
      const data = await res.json();
      if (data.success && data.requireVerification) {
        // Переключаем форму в режим ожидания 6-значного кода
        setRequireCode(true);
        setMessage(data.message);
      } else {
        setMessage(data.error || 'Произошла ошибка при регистрации');
      }
    } catch (err) {
      setMessage('Ошибка подключения к серверу.');
    } finally {
      setLoading(false);
    }
  };

  // Шаг 2: Проверка 6-значного кода
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: verificationCode }),
      });
      const data = await res.json();
      if (data.success) {
        setIsSuccess(true);
        setMessage('Почта успешно подтверждена! Сейчас вы будете перенаправлены на вход.');
        setTimeout(() => {
          navigate({ to: '/login' });
        }, 3000);
      } else {
        setMessage(data.error || 'Неверный код подтверждения');
      }
    } catch (err) {
      setMessage('Ошибка связи с сервером верификации.');
    } finally {
      setLoading(false);
    }
  };

  // Повторный запрос кода, если письмо застряло
  const handleResendCode = async () => {
    setResendLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/auth/register/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message || 'Новый код отправлен!');
    } catch (err) {
      setMessage('Не удалось отправить код повторно.');
    } finally {
      setResendLoading(false);
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden px-4">
      {/* Мягкий фоновый градиент */}
      <div className="absolute inset-0 bg-[image:var(--gradient-primary)] opacity-5 blur-[100px] pointer-events-none" />
      <div className="w-full max-w-md p-8 bg-card border border-border rounded-xl shadow-[var(--shadow-elegant)] relative z-10">
        <h2 className="text-2xl font-bold text-center text-foreground tracking-tight">Регистрация</h2>
        <p className="text-sm text-center text-muted-foreground mt-2 mb-6">
          {requireCode ? 'Подтвердите ваш почтовый ящик' : 'Создайте учетную запись для получения доступа'}
        </p>

        {isSuccess ? (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-lg text-center text-sm font-medium leading-relaxed">
            {message}
          </div>
        ) : requireCode ? (
          /* ЭКРАН ШАГА 2: ВВОД 6-ЗНАЧНОГО КОДА ИЗ ПИСЬМА BREVO */
          <form onSubmit={handleVerifyCode} className="flex flex-col gap-4">
            <div className="p-3.5 bg-primary/5 border border-primary/10 rounded-lg text-xs text-muted-foreground leading-normal text-center mb-1">
              Мы отправили письмо с кодом на <strong className="text-foreground">{email}</strong>. Введите его ниже для активации триал-периода.
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Код подтверждения (6 цифр)</label>
              <input
                type="text"
                required
                maxLength={6}
                pattern="[0-9]*"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="000000"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-center text-base tracking-[6px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
              />
            </div>

            {message && (
              <p className="text-sm font-medium text-primary text-center mt-1">
                {message}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              variant="outline"
              size="lg"
              className="w-full mt-2 border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors font-medium h-11 flex items-center justify-center gap-1"
            >
              {loading ? 'Проверка...' : 'Подтвердить и активировать'}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <button
              type="button"
              disabled={resendLoading}
              onClick={handleResendCode}
              className="text-xs text-muted-foreground hover:text-foreground font-medium transition-colors flex items-center justify-center gap-1.5 mt-2 active:scale-95 mx-auto"
            >
              <RefreshCw className={`h-3 w-3 ${resendLoading ? 'animate-spin' : ''}`} />
              <span>{resendLoading ? 'Отправка...' : 'Отправить код повторно'}</span>
            </button>
          </form>
        ) : (
          /* ЭКРАН ШАГА 1: ВВОД EMAIL И ПАРОЛЯ */
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Пароль</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            
            {message && (
              <p className="text-sm font-medium text-destructive text-center mt-1">
                {message}
              </p>
            )}
            
            <Button
              type="submit"
              disabled={loading}
              variant="outline"
              size="lg"
              className="w-full mt-2 border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors font-medium h-11 flex items-center justify-center gap-1"
              style={{ cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              {loading ? 'Отправка...' : 'Зарегистрироваться'}
              <ArrowRight className="h-4 w-4" />
            </Button>

            {/* ЮРИДИЧЕСКИЙ БЛОК СОГЛАШЕНИЙ ПОД ФОРМОЙ */}
            <p className="text-[11px] text-muted-foreground leading-normal text-center mt-2 px-1">
              Создавая учетную запись, я принимаю{" "}
              <UserAgreementModal>
                <span className="text-foreground font-semibold hover:underline cursor-pointer">
                  Пользовательское соглашение
                </span>
              </UserAgreementModal>
              ,{" "}
              <PrivacyPolicyModal>
                <span className="text-foreground font-semibold hover:underline cursor-pointer">
                  Политику конфиденциальности
                </span>
              </PrivacyPolicyModal>{" "}
              и подтверждаю ознакомление с{" "}
              <RefundPolicyModal>
                <span className="text-foreground font-semibold hover:underline cursor-pointer">
                  Политикой возвратов
                </span>
              </RefundPolicyModal>
              .
            </p>
          </form>
        )}
        
        <p className="text-sm text-center text-muted-foreground mt-6">
          Уже есть учетная запись?{" "}
          <Link to="/login" className="text-foreground font-semibold hover:underline">
            Войти
          </Link>
        </p>
      </div>
    </div>
  );
}
