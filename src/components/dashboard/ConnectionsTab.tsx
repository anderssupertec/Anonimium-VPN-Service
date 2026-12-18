import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Trash2, Shield, Key } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { CartItem, Tariff } from "./types";

interface ConnectionsTabProps {
  cart: CartItem[];
  tariffs: Tariff[];
  expiresAt: string;
  dbConfigs?: any[]; 
  onRemoveFromCart: (id: string) => void;
  onActivateProtocol: (tariffId: string, protocolType: string) => void;
  onNavigateToSupport: () => void;
  onNavigateToTariffs: () => void;
  onUpdateNote?: (subId: number, note: string) => void;
}

export default function ConnectionsTab({
  cart,
  tariffs,
  expiresAt,
  dbConfigs = [], 
  onRemoveFromCart,
  onActivateProtocol,
  onNavigateToSupport,
  onNavigateToTariffs
}: ConnectionsTabProps) {
const isClient = typeof window !== 'undefined';
console.log("[ФРОНТЕНД ДЕБАГ] Массив dbConfigs, пришедший в ConnectionsTab:", dbConfigs);

  const formatTextDate = (dateStr: string) => {
    if (!dateStr || dateStr === 'Не активирован' || dateStr === 'Не указана') return dateStr;
    if (dateStr.includes('.')) return dateStr;

    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}.${parts[1]}.${parts[0]}`; 
    }
    return dateStr;
  };

  if (cart.length === 0) {
    return (
      <Card className="p-8 text-center bg-card border-border shadow-[var(--shadow-elegant)] rounded-xl">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 text-primary">
          <Shield className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-foreground mb-1">Активные VPN-подключения отсутствуют</h3>
        <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
          У вас пока нет активных слотов устройств или выбранных подписок.
        </p>
        <Button
          onClick={onNavigateToTariffs}
          className="bg-[image:var(--gradient-primary)] text-white text-xs h-9 rounded-lg font-medium hover:opacity-90 border-none px-4"
        >
          Выбрать тариф во вкладке «Тарифы»
        </Button>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-6 md:p-8 bg-card border-border shadow-[var(--shadow-elegant)] rounded-xl">
        <h3 className="text-xl font-bold text-foreground tracking-tight mb-2">Настройка VPN-подключений</h3>
        <p className="text-sm text-muted-foreground mb-6 bg-muted/40 p-3 rounded-lg border border-border/50">
          Если вы не знаете какое подключение выбрать, прочитайте статью во вкладке{" "}
          <span onClick={onNavigateToSupport} className="text-primary font-semibold hover:underline cursor-pointer inline-flex items-center gap-0.5">
            «Поддержка» <ArrowRight className="h-3 w-3" />
          </span>. Каждая выбранная конфигурация создает отдельный слот устройства. Активируйте удобный протокол для получения настроек VPN подключения. Вы можете добавлять любое количество конфигураций. Так же не возбраняется перепродажа подключений вашим друзьям или знакомым по вашим собственным тарифам. Так же вы можете добавить описание или задать имя каждой конфигурации. При нажатии на кнопку "Получить конфигурацию" пожалуйста дождитесь ответа сервера, не жмите несколько раз во избежание ошибок в создании настроек. Ответ от сервера последует через несколько секунд.
        </p>

        <div className="flex flex-col gap-6">
          {cart.map((item, index) => {
            const currentTariff = tariffs.find(t => t.title === item.title);
            const limit = currentTariff ? currentTariff.limitGb : 60;

            const currentSlotConfigs = dbConfigs.filter(c => c && c.subscription_id !== undefined && c.subscription_id !== null && Number(c.subscription_id) === Number(item.subscription_id));
            const cfgVless = currentSlotConfigs.find(c => c && c.protocol === 'CascadeVless') || null;
            const cfgCasHyst = currentSlotConfigs.find(c => c && c.protocol === 'CascadeHysteria2') || null;
            const cfgHyst = currentSlotConfigs.find(c => c && c.protocol === 'Hysteria2_DE') || null;
            const cfgAmnezia = currentSlotConfigs.find(c => c && c.protocol === 'AmneziaWG20') || null;
            const cfgSstp = currentSlotConfigs.find(c => c && c.protocol === 'SSTP') || null;

            const usedVless = cfgVless ? (cfgVless.used_mb || 0) / 1024 : 0;
            const usedHysteria = cfgCasHyst ? (cfgCasHyst.used_mb || 0) / 1024 : 0;
            const usedDirectHyst = cfgHyst ? (cfgHyst.used_mb || 0) / 1024 : 0;
            const usedAmnezia = cfgAmnezia ? (cfgAmnezia.used_mb || 0) / 1024 : 0;
            const usedSstp = cfgSstp ? (cfgSstp.used_mb || 0) / 1024 : 0;

            const totalUsed = usedVless + usedHysteria + usedDirectHyst + usedAmnezia + usedSstp;
            const left = Math.max(0, limit - totalUsed);
            const percent = Math.min(100, (totalUsed / limit) * 100);

            const hasVless = !!cfgVless;
            const hasCasHyst = !!cfgCasHyst;
            const hasHyst = !!cfgHyst;
            const hasAmnezia = !!cfgAmnezia;
            const hasSstp = !!cfgSstp;

            return (
              <div key={item.subscription_id || `slot-${index}`} className="p-5 border border-border rounded-xl bg-muted/20 flex flex-col gap-4">

                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start border-b border-border/60 pb-3 gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white bg-slate-700 px-2 py-0.5 rounded border border-slate-600 whitespace-nowrap">
                        Слот №{index + 1}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/5 px-2 py-0.5 rounded border border-primary/20 whitespace-nowrap">
                        {item.title}
                      </span>

                      {dbConfigs && item.subscription_id && dbConfigs.find(c => c && Number(c.subscription_id) === Number(item.subscription_id))?.expires_at && dbConfigs.find(c => c && Number(c.subscription_id) === Number(item.subscription_id))?.expires_at !== 'Не активирован' ? (
                        ((new Date(dbConfigs.find(c => c && Number(c.subscription_id) === Number(item.subscription_id))?.expires_at || 0).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24) <= 8) ? (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded border border-blue-400/20 whitespace-nowrap">
                            Бесплатный триал (7 дней)
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 whitespace-nowrap">
                            Подписка оплачена
                          </span>
                        )
                      ) : (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 whitespace-nowrap">
                          Ожидает активации
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-foreground tracking-tight sm:whitespace-nowrap overflow-hidden text-ellipsis leading-snug mt-1">
                      Конфигурация — <span className="text-primary font-medium">{item.label}</span>
                      <span className="mx-2 text-muted-foreground/40">|</span>
                      {dbConfigs && item.subscription_id && dbConfigs.find(c => c && Number(c.subscription_id) === Number(item.subscription_id))?.expires_at && dbConfigs.find(c => c && Number(c.subscription_id) === Number(item.subscription_id))?.expires_at !== 'Не активирован' ? (
                        <span className="text-xs font-medium text-muted-foreground">Тариф оплачен до: <span className="text-foreground font-bold bg-muted px-1.5 py-0.5 rounded">{formatTextDate(dbConfigs.find(c => c && Number(c.subscription_id) === Number(item.subscription_id))?.expires_at || '')}</span></span>
                      ) : (
                        <span className="text-muted-foreground font-medium text-xs">Активируйте любой протокол ниже</span>
                      )}
                    </h4>
                    <div className="pt-1 max-w-xs">
                      <input
                        type="text"
                        placeholder="Назовите устройство (напр. Мой телефон)..."
                        defaultValue={
                          (() => {
                            try {
                              const saved = localStorage.getItem(`note_sub_${item.subscription_id}`);
                              if (saved !== null) return saved;
                            } catch (e) {}
                            return currentSlotConfigs?.find(c => c.custom_note)?.custom_note || '';
                          })()
                        }
                        onBlur={async (e) => {
                          const val = e.target.value;
                          if (!item.subscription_id) return;

                          try {
                            localStorage.setItem(`note_sub_${item.subscription_id}`, val);
                          } catch (e) {}

                          try {
                            await fetch('/api/user/vpn-config/update-note', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ subscriptionId: item.subscription_id, note: val })
                            });
                          } catch (err) {
                            console.error("Ошибка сохранения имени устройства:", err);
                          }
                        }}
                        className="w-full text-xs bg-background text-foreground placeholder:text-muted-foreground border border-border rounded-md px-2.5 h-7 focus-visible:outline-none focus-visible:border-primary/60 transition-colors font-medium shadow-inner"
                      />
                    </div>
                  </div>

                  <div className="flex justify-start sm:justify-end shrink-0 pt-0.5 sm:pt-0">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex items-center gap-1.5 px-2.5 rounded-lg border border-border/40 hover:border-destructive/20 transition-all font-medium"><Trash2 className="h-3.5 w-3.5" /> <span>Удалить тариф</span></Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="max-w-[90%] sm:max-w-[425px] rounded-xl bg-background border-border">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-base font-bold text-foreground">Удалить этот тариф?</AlertDialogTitle>
                          <AlertDialogDescription className="text-xs text-muted-foreground/90 leading-relaxed pt-2">Вы уверены, что хотите удалить этот тариф подписки? Все выданные конфигурации, сертификаты и ключи доступа для протоколов этого устройства будут безвозвратно уничтожены.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="flex flex-col-reverse sm:flex-row gap-2 mt-4">
                          <AlertDialogCancel className="text-xs h-9 rounded-lg border-input bg-background hover:bg-accent mt-0">Отмена</AlertDialogCancel>
                          <AlertDialogAction onClick={() => onRemoveFromCart(String(item.subscription_id))} className="text-xs h-9 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 border-none">Да, удалить подписку</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="p-3 bg-background border border-border rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-blue-500 bg-blue-500/10 px-2 py-1 rounded whitespace-nowrap flex items-center gap-1">{hasVless && <Key className="h-3 w-3 text-emerald-500" />} <span>Cascade Vless</span></span>
                      <p className="text-xs text-muted-foreground break-words min-w-0">Каскадный VPN. Лучше подходит для телефонов. Приложения: Hiddify, Happ или Karing. Открывает российские сайты напрямую, а остальные через зарубежный сервер. Для доступа к российским сайтам и приложениям VPN отключать не нужно.</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => onActivateProtocol(item.id, 'CascadeVless')} className={`font-medium whitespace-nowrap h-8 sm:w-auto w-full text-xs transition-all duration-300 ${hasVless ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20" : "bg-background text-foreground hover:bg-[image:var(--gradient-primary)] hover:text-white"}`}>{hasVless ? 'Показать настройки' : 'Получить конфигурацию'}</Button>
                  </div>

                  <div className="p-3 bg-background border border-border rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-purple-500 bg-purple-500/10 px-2 py-1 rounded whitespace-nowrap flex items-center gap-1">{hasCasHyst && <Key className="h-3 w-3 text-emerald-500" />} <span>Cascade Hysteria2</span></span>
                      <p className="text-xs text-muted-foreground break-words min-w-0">Каскадный VPN. Также отличное решение для телефонов. Приложения: Hiddify, Happ или Karing. Российские сайты так же открываются напрямую, остальные через зарубежный сервер. Для доступа к российским сайтам и приложениям VPN отключать не нужно.</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => onActivateProtocol(item.id, 'CascadeHysteria2')} className={`font-medium whitespace-nowrap h-8 sm:w-auto w-full text-xs transition-all duration-300 ${hasCasHyst ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20" : "bg-background text-foreground hover:bg-[image:var(--gradient-primary)] hover:text-white"}`}>{hasCasHyst ? 'Показать настройки' : 'Получить конфигурацию'}</Button>
                  </div>

                  <div className="p-3 bg-background border border-border rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-2 py-1 rounded whitespace-nowrap flex items-center gap-1">{hasHyst && <Key className="h-3 w-3 text-emerald-500" />} <span>Прямая Hysteria 2</span></span>
                      <p className="text-xs text-muted-foreground break-words min-w-0">Прямой VPN. Сверхскоростной протокол на базе HTTP/3. Идеален для обхода блокировок. Приложения: Hiddify, Happ или Karing. Для доступа к некоторым российским сайтам придется отключать VPN.</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => onActivateProtocol(item.id, 'Hysteria2_DE')} className={`font-medium whitespace-nowrap h-8 sm:w-auto w-full text-xs transition-all duration-300 ${hasHyst ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20" : "bg-background text-foreground hover:bg-[image:var(--gradient-primary)] hover:text-white"}`}>{hasHyst ? 'Показать настройки' : 'Получить конфигурацию'}</Button>
                  </div>
                  <div className="p-3 bg-background border border-border rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded whitespace-nowrap flex items-center gap-1">{hasAmnezia && <Key className="h-3 w-3 text-emerald-500" />} <span>AmneziaWG 2.0</span></span>
                      <p className="text-xs text-muted-foreground break-words min-w-0">Прямой VPN. Быстрый протокол. Для приложений AmneziaVPN, AmneziaWG для всех операционных систем. Для доступа к некоторым российским сайтам придется отключать VPN.</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => onActivateProtocol(item.id, 'AmneziaWG20')} className={`font-medium whitespace-nowrap h-8 sm:w-auto w-full text-xs transition-all duration-300 ${hasAmnezia ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20" : "bg-background text-foreground hover:bg-[image:var(--gradient-primary)] hover:text-white"}`}>{hasAmnezia ? 'Показать настройки' : 'Получить конфигурацию'}</Button>
                  </div>

                  <div className="p-3 bg-background border border-border rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-orange-500 bg-orange-500/10 px-2 py-1 rounded whitespace-nowrap flex items-center gap-1">{hasSstp && <Key className="h-3 w-3 text-emerald-500" />} <span>SSTP</span></span>
                      <p className="text-xs text-muted-foreground break-words min-w-0">Прямой VPN. Для маршрутизаторов, Windows (нативно) и приложений SSTP Connect (iOS и MacOS) или Open SSTP Client (Android). Для доступа к некоторым российским сайтам придется отключать VPN.</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => onActivateProtocol(item.id, 'SSTP')} className={`font-medium whitespace-nowrap h-8 sm:w-auto w-full text-xs transition-all duration-300 ${hasSstp ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20" : "bg-background text-foreground hover:bg-[image:var(--gradient-primary)] hover:text-white"}`}>{hasSstp ? 'Показать настройки' : 'Получить конфигурацию'}</Button>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-border/60 flex flex-col gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Статистика и лимиты трафика</span>
                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 bg-background/50 border border-border/40 p-4 rounded-xl">
                    <div className="sm:col-span-2 md:col-span-3 flex flex-col gap-1.5 border-b border-border/40 pb-3 mb-1">
                      {usedVless > 0 && <div className="flex justify-between items-center text-xs"><span className="text-muted-foreground">Cascade Vless:</span><span className="font-semibold text-foreground">{usedVless.toFixed(3)} ГБ</span></div>}
                      {usedHysteria > 0 && <div className="flex justify-between items-center text-xs"><span className="text-muted-foreground">Cascade Hysteria2:</span><span className="font-semibold text-foreground">{usedHysteria.toFixed(3)} ГБ</span></div>}
                      {usedDirectHyst > 0 && <div className="flex justify-between items-center text-xs"><span className="text-muted-foreground">Прямая Hysteria 2:</span><span className="font-semibold text-foreground">{usedDirectHyst.toFixed(3)} ГБ</span></div>}
                      {usedAmnezia > 0 && <div className="flex justify-between items-center text-xs"><span className="text-muted-foreground">AmneziaWG 2.0:</span><span className="font-semibold text-foreground">{usedAmnezia.toFixed(3)} ГБ</span></div>}
                      {usedSstp > 0 && <div className="flex justify-between items-center text-xs"><span className="text-muted-foreground">SSTP:</span><span className="font-semibold text-foreground">{usedSstp.toFixed(3)} ГБ</span></div>}
                    </div>

                    <div className="flex flex-col gap-0.5"><span className="text-[11px] text-muted-foreground leading-tight">Всего использовано:</span><strong className="text-sm font-bold text-foreground">{totalUsed.toFixed(3)} ГБ</strong></div>
                    <div className="flex flex-col gap-0.5"><span className="text-[11px] text-muted-foreground leading-tight">Осталось пакета:</span><strong className="text-sm font-bold text-emerald-600">{left.toFixed(3)} ГБ</strong></div>
                    <div className="flex flex-col gap-0.5"><span className="text-[11px] text-muted-foreground leading-tight">Период подписки:</span><strong className="text-sm font-bold text-emerald-600">Активен</strong></div>

                    <div className="sm:col-span-2 md:col-span-3 mt-1">
                      <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full transition-all duration-500" style={{ width: `${percent}%` }} />
                      </div>
                      <div className="flex justify-between items-center mt-1 text-[10px] text-muted-foreground">
                        <span>Лимит пакета: {limit} ГБ</span>
                        <span>Доступно: {(100 - percent).toFixed(1)}%</span>
                      </div>
                    </div>

                    {(() => {
                      const tid = String(item.id || '');
                      let monthlyPrice = 299;

                      if (tid === '101') monthlyPrice = 299;
                      else if (tid === '103') monthlyPrice = 249;
                      else if (tid === '112') monthlyPrice = 200;
                      else if (tid === '201') monthlyPrice = 400;
                      else if (tid === '203') monthlyPrice = 370;
                      else if (tid === '212') monthlyPrice = 340;
                      else if (tid === '301') monthlyPrice = 1000;
                      else if (tid === '303') monthlyPrice = 950;
                      else if (tid === '312') monthlyPrice = 850;
                      else {
                        const title = (item.title || '').toLowerCase();
                        if (title.includes('компьютер') || title.includes('ноутбук')) monthlyPrice = 400;
                        else if (title.includes('дом')) monthlyPrice = 1000;
                        else monthlyPrice = 299;
                      }

                      const price50 = Math.round(monthlyPrice * 0.5);
                      const price100 = monthlyPrice;

                      return (
                        <div className="sm:col-span-2 md:col-span-3 mt-4 pt-4 border-t border-border/40 flex flex-col gap-2">
                          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold pl-1 block text-center sm:text-left">Дополнительный пакет трафика</span>
                          <div className="flex flex-col sm:flex-row gap-2 mt-1">
                            <Button onClick={() => onActivateProtocol(item.id, `EXTRA_50_${monthlyPrice}`)} variant="outline" className="flex-1 bg-background text-foreground hover:bg-primary hover:text-white border border-border text-[11px] h-9 rounded-lg font-medium transition-all shadow-sm">Докупить +50% трафика за {price50} ₽</Button>
                            <Button onClick={() => onActivateProtocol(item.id, `EXTRA_100_${monthlyPrice}`)} variant="outline" className="flex-1 bg-background text-foreground hover:bg-primary hover:text-white border border-border text-[11px] h-9 rounded-lg font-medium transition-all shadow-sm">Докупить +100% трафика за {price100} ₽</Button>
                          </div>
                        </div>
                      );
                    })()}

                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
