import React from 'react';
import { createRoute, Link } from '@tanstack/react-router';
import { XCircle, RefreshCw, HelpCircle, MessageSquare } from 'lucide-react';
import { Route as rootRoute } from '../__root';

function PaymentError() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 text-center bg-gray-50 text-gray-800">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-gray-100 shadow-xl space-y-6">
        <div className="flex justify-center">
          <div className="p-3 bg-red-50 rounded-full border border-red-100">
            <XCircle className="h-14 w-14 text-red-500" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Оплата не удалась</h1>
          <p className="text-sm text-muted-foreground px-2">
            К сожалению, платеж не был завершен. Не беспокойтесь, ваши средства на карте в безопасности, а подписка или баланс просто остались прежними.
          </p>
        </div>

        <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 text-left space-y-2">
          <span className="text-[11px] font-bold text-gray-500 tracking-wider block">ВОЗМОЖНЫЕ ПРИЧИНЫ ОШИБКИ:</span>
          <ul className="text-xs text-gray-600 list-disc list-inside space-y-1 font-medium">
            <li>Недостаточно средств на карте или кошельке.</li>
            <li>Неверно введены номер, срок или CVC-код.</li>
            <li>Банк отклонил операцию из-за лимитов в интернете.</li>
            <li>Время ожидания СМС-кода подтверждения истекло.</li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <Link
            to="/dashboard"
            className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-gray-900 text-white font-semibold text-sm hover:bg-gray-800 active:scale-[0.98] transition-all shadow-sm"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Повторить попытку оплаты</span>
          </Link>
          
          <Link
            to="/dashboard"
            className="block text-xs font-semibold text-gray-500 hover:text-gray-700 py-1 transition"
          >
            Вернуться в личный кабинет
          </Link>
        </div>

        <div className="pt-4 border-t border-gray-100 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <MessageSquare className="h-4 w-4 text-blue-500" />
          <span>Возникли трудности? Напишите нам: <strong>info@company.com</strong></span>
        </div>
      </div>
    </div>
  );
}

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/payment/error',
  component: PaymentError,
});
