import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState, useEffect, Suspense } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Layers, CreditCard, Shield, LifeBuoy, Copy, Check } from "lucide-react";

import { CartItem, Tariff } from "@/components/dashboard/types";
import { TariffsTab } from "@/components/dashboard/TariffsTab";
import { PaymentTab } from "@/components/dashboard/PaymentTab";
import { SupportTab } from "@/components/dashboard/SupportTab";
import ConnectionsTab from "@/components/dashboard/ConnectionsTab";

export const Route = createFileRoute('/dashboard')({
  component: DashboardComponent,
});

const tariffsData: Tariff[] = [
  {
    title: "Тариф для телефона",
    description: "Оптимальная скорость для мессенджеров, соцсетей и веб-серфинга на смартфоне. Ограничение трафика 60Гб в месяц",
    limitGb: 60,
    options: [
      { label: "1 месяц", price: 299, badge: null, popular: false },
      { label: "3 месяца", price: 249, badge: null, popular: false },
      { label: "1 год", price: 200, badge: "Выгодно", popular: true }
    ]
  },
  {
    title: "Тариф для компьютера/ноутбука",
    description: "Повышенная пропускная способность, больше трафика вплоть до 4K/60p на YouTube. Ограничение трафика 350Гб в месяц",
    limitGb: 350,
    options: [
      { label: "1 месяц", price: 400, badge: null, popular: false },
      { label: "3 месяца", price: 370, badge: "Выгодно", popular: true },
      { label: "1 год", price: 340, badge: null, popular: false }
    ]
  },
  {
    title: "Тариф для всего дома",
    description: "Максимальная скорость, стабильное подключение для телефонов, ноутбуков и телевизоров (до 6 устройств). Ограничение трафика 700Гб в месяц",
    limitGb: 700,
    options: [
      { label: "1 месяц", price: 1000, badge: null, popular: false },
      { label: "3 месяца", price: 950, badge: null, popular: false },
      { label: "1 год", price: 850, badge: "Максимум", popular: true }
    ]
  }
];

function DashboardComponent() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'tariffs' | 'payment' | 'connections' | 'support'>('tariffs');
  const [subscriptionStatus] = useState('Тестовый период (7 дней)');
  const [expiresAt, setExpiresAt] = useState('');

  // Массив созданных в SQLite конфигураций пользователя
  const [dbConfigs, setDbConfigs] = useState<any[]>([]);

  const [credsModalOpen, setCredsModalOpen] = useState(false);
  const [currentCreds, setCurrentCreds] = useState({ protocol: '', username: '', password: '', server: '' });
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<CartItem[]>([]);

  // Безопасное сохранение КОРЗИНЫ с защитой от сбоев SSR сервера
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem('company_cart', JSON.stringify(cart));
    }
  }, [cart]);

  // Безопасное сохранение ПОДПИСОК
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem('company_subscriptions', JSON.stringify(subscriptions));
    }
  }, [subscriptions]);
  // Фоново запрашиваем ключи из базы данных сайта
  const loadUserVpnConfigs = async () => {
    try {
      const res = await fetch('/api/user/vpn-configs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (data.success && data.configs) {
        // Сохраняем реальные сырые данные из SQLite (включая custom_note и expires_at)
        setDbConfigs(data.configs);

        // ==== УМНОЕ ВОССТАНОВЛЕНИЕ СЛОТОВ БЕЗ ЗАТИРАНИЯ ПАМЯТИ ====
        if (data.configs.length > 0) {
          const uniqueSubscriptionIds = Array.from(new Set(data.configs.map((c: any) => Number(c.subscription_id))));

          const restoredSubs: CartItem[] = uniqueSubscriptionIds.map(subId => {
            const sample = data.configs.find((c: any) => Number(c.subscription_id) === subId);
            const tid = String(sample?.tariff_id || '101');

            let title = "Тариф для телефона";
            let label = "1 месяц";

            if (tid.startsWith('1')) title = "Тариф для телефона";
            else if (tid.startsWith('2')) title = "Тариф для компьютера/ноутбука";
            else if (tid.startsWith('3')) title = "Тариф для всего дома";

            if (tid.endsWith('03')) label = "3 месяца";
            else if (tid.endsWith('12')) label = "1 год";

            return {
              id: tid,
              subscription_id: subId,
              title: title,
              label: label,
              price: tid.startsWith('1') ? 299 : tid.startsWith('2') ? 400 : 1000, // Подставляем базовую цену биллинга
              quantity: 1
            };
          });

          setSubscriptions(restoredSubs);
          localStorage.setItem('company_subscriptions', JSON.stringify(restoredSubs));
        }

        // Берем реальную дату окончания первой активной подписки из базы данных
        const firstActive = data.configs.find((c: any) => c.expires_at && c.expires_at !== 'Не активирован');
        if (firstActive && firstActive.expires_at) {
          setExpiresAt(String(firstActive.expires_at));
        }
      }
    } catch (err) {
      console.error("Ошибка загрузки ключей:", err);
    }
  };

  useEffect(() => {
    // Безопасное восстановление данных из кэша строго после монтирования компонента на клиенте
    try {
      const savedCart = localStorage.getItem('company_cart');
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedSubs = localStorage.getItem('company_subscriptions');
      if (savedSubs) setSubscriptions(JSON.parse(savedSubs));
    } catch (e) {
      console.error("Ошибка ленивой загрузки кэша:", e);
    }

    // === ИНТЕГРАЦИЯ TELEGRAM MINI APP: АВТОМАТИЧЕСКИЙ ВХОД ===
    // Проверяем, доступен ли глобальный объект Telegram WebApp
    const webapp = (window as any).Telegram?.WebApp;

    if (webapp && webapp.initData) {
      webapp.ready();
      webapp.expand(); // Разворачиваем шторку на весь экран смартфона

      // Отправляем initData на бэкенд для мгновенной авторизации/регистрации
      fetch('/api/auth/telegram-preload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: webapp.initData })
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // Записываем данные в localStorage, как при обычном входе
          localStorage.setItem('userId', data.user.id);
          localStorage.setItem('userEmail', data.user.email);
          
          setEmail(data.user.email);
          setUserId(data.user.id);
          setLoading(false);

          // Загружаем конфигурации VPN для этого пользователя
          loadUserVpnConfigs();
        } else {
          console.error("Ошибка авторизации Telegram:", data.error);
          navigate({ to: '/login' });
        }
      })
      .catch(err => {
        console.error("Сетевая ошибка при предзагрузке Telegram:", err);
        navigate({ to: '/login' });
      });

      return; // Прерываем дальнейшее выполнение стандартного useEffect, так как мы вошли через TG
    }
    // ========================================================

    // СТАНДАРТНАЯ ЛОГИКА: личность пользователя подтверждает серверная сессия,
    // а не значения userId/email из localStorage.
    fetch('/api/auth/session')
      .then(async (res) => {
        if (!res.ok) throw new Error('Сессия отсутствует или истекла');
        return res.json();
      })
      .then((data) => {
        if (!data.success || !data.user?.id) throw new Error('Некорректный ответ сессии');

        const authenticatedId = String(data.user.id);
        const authenticatedEmail = data.user.email;
        localStorage.setItem('userId', authenticatedId);
        localStorage.setItem('userEmail', authenticatedEmail);
        setEmail(authenticatedEmail);
        setUserId(authenticatedId);
        setLoading(false);
        loadUserVpnConfigs();
      })
      .catch(() => {
        localStorage.removeItem('userId');
        localStorage.removeItem('userEmail');
        navigate({ to: '/login' });
      });

  }, [navigate]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Ошибка завершения серверной сессии:', err);
    } finally {
      localStorage.clear();
      const webapp = (window as any).Telegram?.WebApp;
      if (webapp && webapp.initData) {
        webapp.close();
      } else {
        navigate({ to: '/' });
      }
    }
  };

  const handleTariffSelect = (tariffTitle: string, optionLabel: string, optionPrice: number) => {
    // Есть ли уже хоть одна конфигурация/слот в базе данных сайта?
    const hasExistingSubscription = dbConfigs.length > 0;

    // 1. МГНОВЕННЫЙ ВИЗУАЛЬНЫЙ ПЕРЕХОД ДЛЯ КЛИЕНТА
    if (!hasExistingSubscription) {
      setActiveTab('connections'); // Триальщика сразу ведём в подключения
    } else {
      setActiveTab('payment');     // Коммерческого клиента сразу ведём на оплату
    }

    let numericId = '101';
    const title = tariffTitle.toLowerCase();
    const label = optionLabel.toLowerCase();
    let monthsMultiplier = 1;

    if (title.includes('телефон') || title.includes('phone')) {
      if (label.includes('3')) { numericId = '103'; monthsMultiplier = 3; }
      else if (label.includes('год') || label.includes('12')) { numericId = '112'; monthsMultiplier = 12; }
      else { numericId = '101'; monthsMultiplier = 1; }
    } else if (title.includes('компьютер') || title.includes('ноутбук') || title.includes('pc')) {
      if (label.includes('3')) { numericId = '203'; monthsMultiplier = 3; }
      else if (label.includes('год') || label.includes('12')) { numericId = '212'; monthsMultiplier = 12; }
      else { numericId = '201'; monthsMultiplier = 1; }
    } else if (title.includes('дом') || title.includes('home')) {
      if (label.includes('3')) { numericId = '303'; monthsMultiplier = 3; }
      else if (label.includes('год') || label.includes('12')) { numericId = '312'; monthsMultiplier = 12; }
      else { numericId = '301'; monthsMultiplier = 1; }
    }

    const finalPeriodPrice = optionPrice * monthsMultiplier;
    const generatedSubId = Date.now() + Math.floor(Math.random() * 1000);

    const newItem: CartItem = {
      id: numericId,
      subscription_id: generatedSubId,
      title: tariffTitle,
      label: optionLabel,
      price: finalPeriodPrice,
      quantity: 1
    };

    if (!hasExistingSubscription) {
      // СЦЕНАРИЙ А: Активация бесплатного триала
      setCart(prev => prev.find(i => i.subscription_id === generatedSubId) ? prev : [...prev, newItem]);
      setSubscriptions(prev => {
        const nextSubs = prev.find(i => i.subscription_id === generatedSubId) ? prev : [...prev, newItem];
        localStorage.setItem('company_subscriptions', JSON.stringify(nextSubs));
        return nextSubs;
      });

      if (userId) {
        fetch('/api/user/subscription/reserve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tariffId: numericId, subscriptionId: generatedSubId })
        })
        .then(async (res) => {
          const data = await res.json();
          if (data.success) {
            const resConfigs = await fetch('/api/user/vpn-configs', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({})
            });
            const configsData = await resConfigs.json();
            if (configsData.success && configsData.configs) {
              setDbConfigs(configsData.configs);
            }
          }
        })
        .catch(err => console.error("Ошибка фонового резервирования триала:", err));
      }
    } else {
      // СЦЕНАРИЙ Б: Коммерческая покупка (только в корзину оплаты)
      setCart(prev => {
        const nextCart = prev.find(i => i.subscription_id === generatedSubId) ? prev : [...prev, newItem];
        localStorage.setItem('company_cart', JSON.stringify(nextCart));
        return nextCart;
      });
    }
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id && String(item.subscription_id) !== String(id)));
  };

  const removeSubscription = async (subId: string | number) => {
    if (!userId) return;

    try {
      const res = await fetch('/api/user/tariff/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriptionId: Number(subId) })
      });
      const data = await res.json();

      if (data.success) {
        // 1. Удаляем плашку устройства со вкладки «Подключения»
        setSubscriptions(prev => prev.filter(item => String(item.subscription_id) !== String(subId)));
        setDbConfigs(prev => prev.filter(c => String(c.subscription_id) !== String(subId)));

        // 2. Автоматическое вычеркивание тарифа из вкладки «Оплата» (корзины) при удалении слота устройств
        setCart(prev => {
          const updatedCart = prev.filter(item => String(item.subscription_id) !== String(subId));
          localStorage.setItem('company_cart', JSON.stringify(updatedCart));
          return updatedCart;
        });
      } else {
        alert(`Ошибка удаления на сервере: ${data.error}`);
      }
    } catch (err) {
      alert('Сбой сети при попытке удалить тариф.');
    }
  };
  const handleActivateProtocol = async (tariffId: string, protocolType: string, subscriptionId?: number) => {
    if (protocolType.startsWith('EXTRA_')) {
      if (!userId) return;
      try {
        const parts = protocolType.split('_');
        const percentType = parts[1];
        const basePrice = Number(parts[2]);
        const finalAmount = percentType === '100' ? basePrice : Math.round(basePrice * 0.5);
        const extraTariffId = `${tariffId}-EXTRA-${percentType}`;

        const res = await fetch('/api/payment/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: [{ tariffId: extraTariffId, subscriptionId, quantity: 1 }] })
        });
        const payData = await res.json();
        if (payData && payData.success && payData.url) {
          window.location.href = payData.url;
          return;
        } else {
          alert("Ошибка шлюза при формировании доп-пакета.");
          return;
        }
      } catch (err) {
        alert("Сбой сети при связи с модулем оплаты.");
        return;
      }
    }

    if (!userId) return;

    // Проверяем наличие конфига СТРОГО с учетом сквозного subscription_id подписки
    const existing = dbConfigs.find(c => 
      c.protocol === protocolType && 
      String(c.tariff_id) === String(tariffId) && 
      (subscriptionId ? Number(c.subscription_id) === Number(subscriptionId) : true)
    );

    if (existing) {
      setCurrentCreds({
        protocol: protocolType,
        username: existing.vpn_username,
        password: existing.vpn_password,
        server: 'cdninbound.cloud-ip.cc'
      });
      setCredsModalOpen(true);
      return;
    }

    try {
      const res = await fetch('/api/vpn/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tariffId, protocol: protocolType, subscriptionId })
      });
      const data = await res.json();
      if (data.success) {
        setCurrentCreds({
          protocol: protocolType,
          username: data.username,
          password: data.password,
          server: 'cdninbound.cloud-ip.cc'
        });
        setCredsModalOpen(true);
        loadUserVpnConfigs();
      } else {
        alert(`Ошибка: ${data.error}`);
      }
    } catch (err: any) {
      alert(`Ошибка сети: ${err.message}`);
    }
  };

  const handleCopyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground text-sm font-medium">Авторизация...</div>;
  }
  return (
    <div className="min-h-screen bg-background relative overflow-hidden px-4 py-8 md:py-12">
      <div className="absolute inset-0 bg-[image:var(--gradient-primary)] opacity-5 blur-[100px] pointer-events-none" />
      <div className="w-full max-w-6xl mx-auto relative z-10">

        {/* Шапка (Очищена от запутанных общих статусов и дат) */}
        <Card className="p-6 md:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 bg-card border-border shadow-sm rounded-xl">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-foreground tracking-tight">Личный кабинет company</h2>
            <div className="mt-1.5">
              <p className="text-sm text-muted-foreground">Учетная запись: <strong className="text-foreground font-semibold">{email}</strong></p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout}>Выйти</Button>
        </Card>
        
        {/* Закладки */}
        <div className="flex gap-2 p-1 bg-muted/60 border border-border/60 rounded-xl mb-8 overflow-x-auto scrollbar-none snap-x">
          <button onClick={() => setActiveTab('tariffs')} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap snap-center ${activeTab === 'tariffs' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground'}`}><Layers className="h-4 w-4" /> Тарифы</button>
          <button onClick={() => setActiveTab('payment')} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap snap-center ${activeTab === 'payment' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground'}`}><CreditCard className="h-4 w-4" /> Оплата</button>
          <button onClick={() => setActiveTab('connections')} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap snap-center ${activeTab === 'connections' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground'}`}><Shield className="h-4 w-4" /> Подключения</button>
          <button onClick={() => setActiveTab('support')} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap snap-center ${activeTab === 'support' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground'}`}><LifeBuoy className="h-4 w-4" /> Поддержка</button>
        </div>

        {/* Содержимое вкладок */}
        {activeTab === 'tariffs' && <TariffsTab tariffs={tariffsData} onTariffSelect={handleTariffSelect} />}
        {activeTab === 'payment' && <PaymentTab cart={cart} totalPrice={totalPrice} onUpdateQuantity={(id, delta) => setCart(prev => prev.map(item => (item.id === id || String(item.subscription_id) === String(id)) ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item))} onRemoveFromCart={removeFromCart} onNavigateToConnections={() => setActiveTab('connections')} onNavigateToTariffs={() => setActiveTab('tariffs')} />}

        {activeTab === 'connections' && (
          <Suspense fallback={<div className="p-8 text-center text-xs text-muted-foreground bg-card border border-border rounded-xl">Загрузка конфигураций...</div>}>
            <ConnectionsTab
              cart={subscriptions}
              tariffs={tariffsData}
              expiresAt={expiresAt}
              dbConfigs={dbConfigs}
              onRemoveFromCart={removeSubscription}
              onActivateProtocol={(tid, ptype) => {
                const matchingSub = subscriptions.find(s => s.id === tid);
                handleActivateProtocol(tid, ptype, matchingSub?.subscription_id);
              }}
              onNavigateToSupport={() => setActiveTab('support')}
              onNavigateToTariffs={() => setActiveTab('tariffs')}

              // МГНОВЕННО ОБНОВЛЯЕМ ПАМЯТЬ ДЛЯ ВСЕХ ПРОТОКОЛОВ ЭТОГО СЛОТА
              onUpdateNote={(subId, noteText) => {
                setDbConfigs(prev => prev.map(cfg =>
                  Number(cfg.subscription_id) === Number(subId)
                    ? { ...cfg, custom_note: noteText }
                    : cfg
                ));
              }}
            />
          </Suspense>
        )}

        {activeTab === 'support' && <SupportTab />}
      </div>

      <Dialog open={credsModalOpen} onOpenChange={setCredsModalOpen}>
        <DialogContent className="max-w-md w-[90%] rounded-xl bg-card border-border shadow-sm p-6 text-foreground flex flex-col gap-0">
          <DialogHeader className="border-b border-border/60 pb-3 mb-4">
            <DialogTitle className="text-base font-bold flex items-center gap-2"><Shield className="h-4 w-4 text-primary" /><span>Данные для настройки {currentCreds.protocol}</span></DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 text-xs md:text-sm flex-1">
            <p className="text-muted-foreground leading-relaxed">
              {currentCreds.protocol === 'AmneziaWG20' && "Вставьте конфигурацию в приложение AmneziaVPN."}
              {(currentCreds.protocol === 'Hysteria2_DE' || currentCreds.protocol === 'CascadeHysteria2') && "Импортируйте ссылку ниже в приложения Hiddify, Happ или Karing."}
              {currentCreds.protocol === 'CascadeVless' && "Импортируйте ссылку ниже в приложения Hiddify, Happ или Karing."}
              {currentCreds.protocol === 'SSTP' && "Используйте эти реквизиты для настройки SSTP соединения."}
            </p>
            
            {currentCreds.protocol === 'AmneziaWG20' ? (
              <div className="space-y-3">
                <textarea readOnly rows={12} value={currentCreds.password} className="w-full rounded-xl border border-border/80 bg-background p-3 font-mono text-[11px] focus-visible:outline-none resize-none shadow-inner" />
                <Button onClick={() => handleCopyToClipboard(currentCreds.password, 'amnezia_text')} className="w-full text-xs h-10 bg-primary text-white border-none rounded-lg font-semibold">{copiedField === 'amnezia_text' ? <span>Скопировано!</span> : <span>Скопировать весь текст конфигурации</span>}</Button>
              </div>
            ) : (currentCreds.protocol === 'Hysteria2_DE' || currentCreds.protocol === 'CascadeHysteria2' || currentCreds.protocol === 'CascadeVless') ? (
              <div className="space-y-3 bg-muted/30 border border-border p-4 rounded-xl font-medium">
                <div className="flex flex-col gap-3 bg-background border border-border/60 p-3 rounded-lg">
                  <span className="font-mono text-primary text-xs select-all whitespace-pre-wrap break-all leading-normal">
                    {currentCreds.password}
                  </span>
                  <button
                    onClick={() => handleCopyToClipboard(currentCreds.password, 'link')}
                    className="w-full h-8 px-2.5 rounded-md bg-secondary text-[11px] font-semibold border border-border/40 hover:bg-secondary/80 transition-all shrink-0"
                  >
                    {copiedField === 'link' ? <span>✓ Ссылка скопирована</span> : <span>Копировать ссылку</span>}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 bg-muted/30 border border-border p-4 rounded-xl font-medium text-xs">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold pl-1">Hostname (Server)</span>
                  <div className="flex justify-between bg-background border border-border/60 px-3 h-9 rounded-lg items-center">
                    <span className="truncate font-mono text-primary">{currentCreds.server}</span>
                    <button onClick={() => handleCopyToClipboard(currentCreds.server, 'server')}>{copiedField === 'server' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}</button>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold pl-1">Login (Username)</span>
                  <div className="flex justify-between bg-background border border-border/60 px-3 h-9 rounded-lg items-center">
                    <span className="truncate font-mono text-foreground">{currentCreds.username}</span>
                    <button onClick={() => handleCopyToClipboard(currentCreds.username, 'user')}>{copiedField === 'user' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}</button>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold pl-1">Password</span>
                  <div className="flex justify-between bg-background border border-border/60 px-3 h-9 rounded-lg items-center">
                    <span className="truncate font-mono text-foreground">{currentCreds.password}</span>
                    <button onClick={() => handleCopyToClipboard(currentCreds.password, 'pass')}>{copiedField === 'pass' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}</button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* НОВАЯ НИЖНЯЯ ПАНЕЛЬ С КНОПКАМИ */}
          <div className="flex flex-col sm:flex-row gap-2 mt-6 pt-4 border-t border-border/60 w-full">
            <Button
              type="button"
              variant="outline"
              className="text-xs h-10 rounded-lg flex items-center justify-center gap-1.5 border-primary/30 text-primary hover:bg-primary/5 w-full sm:flex-1 font-semibold transition-all"
              onClick={() => {
                setCredsModalOpen(false); // Закрываем окно получения конфигурации
                setActiveTab('support');  // Переключаем в личном кабинете на вкладку поддержки
              }}
            >
              <LifeBuoy className="h-4 w-4" />
              <span>Посмотреть инструкцию</span>
            </Button>

            <Button 
              type="button" 
              variant="ghost"
              className="text-xs h-10 rounded-lg w-full sm:w-24 bg-muted hover:bg-muted/80 text-foreground border border-border/50 font-medium transition-all"
              onClick={() => setCredsModalOpen(false)}
            >
              Закрыть
            </Button>
          </div>

        </DialogContent>
      </Dialog>
    </div>
  );
}
