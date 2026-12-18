import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Minus, Plus, Trash2, ArrowRight, CreditCard } from "lucide-react";
import { CartItem } from "./types";

interface PaymentTabProps {
  cart: CartItem[];
  totalPrice: number;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveFromCart: (id: string) => void;
  onNavigateToConnections: () => void;
  onNavigateToTariffs: () => void;
  dbConfigs?: any[];
}

export function PaymentTab({ cart, totalPrice, onUpdateQuantity, onRemoveFromCart, onNavigateToConnections, onNavigateToTariffs, dbConfigs = [] }: PaymentTabProps) {
  
  // Вычисляем примерную дату, до которой будет продлен сервис (Текущая дата + 30 дней)
  const getFutureExpireDate = () => {
    // ЗАЩИТА: Если корзина пустая, сразу возвращаем пустую строку, чтобы React не падал по ошибке #419
    if (!cart || cart.length === 0) {
      if (dbConfigs && dbConfigs.length > 0) {
        const firstConfig = dbConfigs.find(c => c && c.expires_at && c.expires_at !== 'Не активирован');
        if (firstConfig && firstConfig.expires_at) return new Date(firstConfig.expires_at).toLocaleDateString('ru-RU');
      }
      return new Date().toLocaleDateString('ru-RU');
    }
    // 1. Пытаемся найти максимальную дату окончания среди всех активных конфигураций в базе
    let baseDate = new Date();
    
    if (dbConfigs && dbConfigs.length > 0) {
      // Ищем самую дальнюю дату окончания подписок пользователя
      const validDates = dbConfigs
        .map(c => c.expires_at)
        .filter(d => d && d !== 'Не активирован' && d !== 'Не указана')
        .map(d => new Date(d));

      if (validDates.length > 0) {
        const maxDate = new Date(Math.max(...validDates.map(d => d.getTime())));
        // Если дата из базы еще в будущем — отталкиваемся от неё!
        if (maxDate > baseDate) {
          baseDate = maxDate;
        }
      }
    }

    // 2. Вычисляем, на сколько дней нужно продлить, исходя из выбранного в корзине пакета
    let daysToAdd = 30; // Дефолт 1 месяц
    
    const currentItem = cart[0]; // Теперь это на 100% безопасно, так как мы проверили длину массива выше!
    if (currentItem) {
      const label = (currentItem.label || '').toLowerCase();
      if (label.includes('3')) daysToAdd = 90;       // 3 месяца
      else if (label.includes('год') || label.includes('12')) daysToAdd = 365; // 1 год
    }

    // Прибавляем дни к базовой дате подписки
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    return baseDate.toLocaleDateString('ru-RU');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Информационный блок о периодах и датах */}
      <Card className="p-5 bg-blue-50/60 border border-blue-200/80 rounded-xl flex items-start gap-3.5 shadow-sm">
        <div className="p-2 bg-blue-500/10 text-blue-600 rounded-lg shrink-0 mt-0.5">
          <Calendar className="h-5 w-5" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-blue-900">Информация о следующем платеже</h4>
          <p className="text-xs text-blue-800 mt-1 leading-relaxed">
            Модель обслуживания вашего тарифа — подписочная. При успешном прохождении платежа ваш лимит трафика будет полностью обновлен, а доступ продлится ровно на выбранный период действия пакета.
          </p>
        </div>
      </Card>

      {/* ==== УМНЫЙ ПРЕДУПРЕЖДАЮЩИЙ БАННЕР ДЛЯ ПОДПИСОК ==== */}
      {cart.length > 0 && (
        <Card className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl flex items-start gap-3.5 shadow-sm">
          <div className="p-2 bg-amber-500/10 text-amber-600 rounded-lg shrink-0 mt-0.5">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-amber-900">Важная информация об активации</h4>
            <p className="text-xs text-amber-800 mt-1 leading-relaxed">
              Поскольку вам уже предоставлен бесплатный тестовый период, данная подписка является коммерческой. Новый слот устройства и доступ к генерации VPN-конфигураций появятся во вкладке <strong className="text-amber-900">«Подключения»</strong> автоматически сразу после подтверждения успешной оплаты платежным шлюзом.
            </p>
          </div>
        </Card>
      )}
      {/* ========================================================== */}

      <Card className="p-6 md:p-8 bg-card border-border shadow-[var(--shadow-elegant)] rounded-xl">
        <h3 className="text-lg font-bold text-foreground tracking-tight mb-4">Выбранные подписки для продления (Корзина платежей)</h3>
        {cart.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
            Здесь будут отображаться подписки к оплате. Выберите период на вкладке <span className="text-primary font-medium cursor-pointer underline" onClick={onNavigateToTariffs}>«Тарифы»</span>.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {cart.map((item) => (
              <div key={item.subscription_id || item.id} className="p-4 bg-muted/40 border border-border rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">Период: <span className="font-medium text-foreground">{item.label}</span> — {item.price} ₽/мес</p>
                  
                  {/* ИНДИВИДУАЛЬНЫЙ КОНТРОЛЬ ДАТ ДЛЯ КАЖДОГО СЛОТА ПОДПИСКИ */}
                  {(() => {
                    const targetConfig = dbConfigs?.find(c => c && Number(c.subscription_id) === Number(item.subscription_id));
                    const currentExpire = targetConfig?.expires_at;

                    if (currentExpire && currentExpire !== 'Не активирован') {
                      return (
                        <span className="block text-[10px] text-primary mt-1 font-medium bg-primary/5 px-2 py-0.5 rounded border border-primary/10 w-fit">
                          Текущий слот оплачен до: <strong className="font-bold">{currentExpire}</strong>
                        </span>
                      );
                    }
                    return (
                      <span className="block text-[10px] text-amber-600 mt-1 font-medium bg-amber-500/5 px-2 py-0.5 rounded border border-amber-500/10 w-fit">
                        Новое подключение (активируется после подтверждения оплаты)
                      </span>
                    );
                  })()}
                </div>
                <div className="flex items-center justify-between w-full sm:w-auto gap-6">
                  <div className="flex items-center gap-2 bg-background border border-border rounded-lg p-1">
                    <button onClick={() => onUpdateQuantity(String(item.subscription_id || item.id), -1)} className="p-1 text-muted-foreground rounded"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="text-xs font-bold text-foreground px-2 min-w-[1.5rem] text-center">{item.quantity}</span>
                    <button onClick={() => onUpdateQuantity(String(item.subscription_id || item.id), 1)} className="p-1 text-muted-foreground rounded"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground">{item.price * item.quantity} ₽</p>
                  </div>
                  <button onClick={() => onRemoveFromCart(String(item.subscription_id || item.id))} className="p-2 text-muted-foreground hover:text-destructive rounded-lg transition-colors border border-transparent hover:border-border bg-background/50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
            <div className="pt-4 border-t border-border/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <p className="text-xs text-muted-foreground">Вы можете оплатить все подписки одной транзакцией.</p>
              <div className="text-left sm:text-right w-full sm:w-auto">
                <span className="text-xs text-muted-foreground">Итого к оплате:</span>
                <p className="text-2xl font-bold text-foreground">{totalPrice} ₽</p>
              </div>
            </div>
            
            <Button 
              onClick={async () => {
                if (cart.length === 0) return;
                try {
                  const res = await fetch('/api/payment/create', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ items: cart.map((item) => ({ tariffId: item.id, subscriptionId: item.subscription_id, quantity: item.quantity || 1 })) })
                  });
                  const data = await res.json();
                  if (data.success && data.url) {
                    window.location.href = data.url;
                  } else {
                    alert('Ошибка платежного шлюза');
                  }
                } catch (e) { alert('Ошибка сети при создании платежа'); }
              }}
              className="w-full mt-4 bg-[image:var(--gradient-primary)] text-white border-none h-11 font-medium rounded-xl flex items-center justify-center gap-1 hover:opacity-90"
            >
              Перейти к оплате подписок <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
