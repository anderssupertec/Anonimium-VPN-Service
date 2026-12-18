import React from 'react';
import { createRoute, Link } from '@tanstack/react-router';
import { CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';
import { Route as rootRoute } from '../__root';

function PaymentSuccess() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 text-center bg-gray-50 text-gray-800">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-gray-100 shadow-xl space-y-6">
        <div className="flex justify-center">
          <div className="p-3 bg-green-50 rounded-full border border-green-100">
            <CheckCircle2 className="h-14 w-14 text-green-500" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Платёж принят!</h1>
          <p className="text-sm text-muted-foreground px-2">
            Спасибо, что выбрали Anonimium. Платёжный шлюз подтвердил оплату; обновление подписки может занять немного времени.
          </p>
        </div>

        <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 text-left space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-gray-900">
            <ShieldCheck className="h-4 w-4 text-blue-500" />
            <span>ЧТО ДАЛЬШЕ?</span>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            <strong>Что дальше:</strong> вернитесь в личный кабинет и откройте вкладку «Подключения». Если изменения ещё не появились, обновите страницу через несколько секунд. Если доступ не восстановился, напишите в поддержку.
          </p>
        </div>

        <Link
          to="/dashboard"
          className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm shadow-md hover:opacity-95 active:scale-[0.98] transition-all duration-200"
        >
          <span>Перейти в личный кабинет</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/payment/success',
  component: PaymentSuccess,
});
