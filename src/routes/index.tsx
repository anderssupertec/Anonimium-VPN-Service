import { useState, useEffect } from "react"; // Добавлен обязательный импорт хуков React
import { 
 UserAgreementModal, 
 PrivacyPolicyModal, 
 DataConsentModal, 
 RefundPolicyModal, 
 AcceptableUsePolicyModal,
 CookiePolicyModal 
} from "@/components/landing/LegalModals";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import heroBg from "@/assets/hero-bg.jpg";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
 Zap,
 ShieldCheck,
 Smartphone,
 Rocket,
 Globe,
 Lock,
 Settings,
 ArrowRight,
 Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/")({
 component: Index,
 head: () => ({
 meta: [
 { title: "Доступ к любимым сервисам — без ограничений" },
 {
 name: "description",
 content: "Telegram, YouTube, Instagram, Facebook и другие — работают стабильно и быстро. Подключение за 2 минуты.",
 },
 ],
 }),
});

function Index() {
  const [showCookieBanner, setShowCookieBanner] = useState(false);

  useEffect(() => {
    // === 1. ПОДКЛЮЧЕНИЕ TELEGRAM MINI APP SCRIPT ===
    const existingScript = document.getElementById('telegram-webapp-script');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'telegram-webapp-script';
      
      const domain = 'https://telegram.org';
      const filePath = '/js/telegram-web-app.js';
      script.src = domain + filePath;
      
      script.async = true;
      document.head.appendChild(script);
    }

    // === 3. КОД КУКИ-БАННЕРА ДЛЯ ОБЫЧНЫХ ПОЛЬЗОВАТЕЛЕЙ ИЗ БРАУЗЕРА ===
    if (typeof window !== 'undefined') {
      const isAccepted = localStorage.getItem("anonimium_cookies_accepted");
      if (!isAccepted) {
        const timer = setTimeout(() => setShowCookieBanner(true), 1000);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleAcceptCookies = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem("anonimium_cookies_accepted", "true");
      setShowCookieBanner(false);
    }
  };


 return (
 <main className="min-h-screen bg-background text-foreground">
 {/* HERO */}
 <section
 className="relative overflow-hidden"
 style={{
 backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.6), rgba(255,255,255,0.95)), url(${heroBg})`,
 backgroundSize: "cover",
 backgroundPosition: "center",
 }}
 >
 <nav className="container mx-auto flex items-center justify-between px-6 py-6">
 <div className="flex items-center gap-2 font-bold text-lg">
 <div className="h-8 w-8 rounded-lg bg-[image:var(--gradient-primary)] grid place-items-center">
 <Sparkles className="h-4 w-4 text-primary-foreground" />
 </div>
 <span>Company</span>
 </div>
 <Button variant="ghost" size="sm" asChild>
 <Link to="/login">Войти</Link>
 </Button>
 </nav>
 <div className="container mx-auto px-6 pt-12 pb-24 md:pt-20 md:pb-32 text-center max-w-4xl">
 <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary border border-border text-sm text-muted-foreground mb-6">
 <Sparkles className="h-3.5 w-3.5 text-primary" />
 Стабильный доступ без ограничений
 </div>
 <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight">
 Доступ к любимым сервисам —{" "}
 <span className="bg-[image:var(--gradient-primary)] bg-clip-text text-transparent">
 без ограничений
 </span>
 </h1>
 <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
 Telegram, YouTube, Instagram, Facebook и другие — работают стабильно и быстро
 </p>
<div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center items-center">
  {/* Стандартная кнопка регистрации по почте */}
  <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
    <Link to="/register">Попробовать бесплатно</Link>
  </Button>

  {/* Новая нативная кнопка для быстрого перехода в Telegram */}
  <Button 
    size="lg" 
    className="w-full sm:w-auto bg-[#24A1DE] hover:bg-[#24A1DE]/90 text-white border-none flex items-center justify-center gap-2 shadow-md"
    onClick={() => window.open('https://t.me/CompanyVPN_bot', '_blank')}
  >
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>    </svg>
    Войти через Telegram
  </Button>
</div>
 <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
 {[
 { icon: Zap, text: "Быстрое подключение" },
 { icon: ShieldCheck, text: "Безопасно и приватно" },
 { icon: Smartphone, text: "Работает на всех устройствах" },
 ].map(({ icon: Icon, text }) => (
 <div key={text} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-card/70 backdrop-blur border border-border shadow-[var(--shadow-soft)]">
 <Icon className="h-4 w-4 text-primary" />
 <span className="text-sm font-medium">{text}</span>
 </div>
 ))}
 </div>
 </div>
 </section>
 {/* PAIN → SOLUTION */}
 <section className="container mx-auto px-6 py-20 md:py-28">
   <div className="flex flex-col gap-6 max-w-5xl mx-auto">
     
     <div className="grid md:grid-cols-2 gap-6">
       <Card className="p-8 border-border bg-card">
         <div className="text-sm font-semibold text-destructive uppercase tracking-wide mb-3">Проблема</div>
         <h3 className="text-2xl font-semibold mb-3">Сервисы не открываются</h3>
         <p className="text-muted-foreground">
           Любимые приложения тормозят или работают нестабильно. Видео загружается часами, сообщения не доходят.
         </p>
       </Card>
       <Card className="p-8 border-primary/30 bg-[image:var(--gradient-soft)] shadow-[var(--shadow-soft)]">
         <div className="text-sm font-semibold text-primary uppercase tracking-wide mb-3">Решение</div>
         <h3 className="text-2xl font-semibold mb-3">Стабильный доступ</h3>
         <p className="text-muted-foreground">
           Подключаем вас через защищённую network — без сложных настроек. Всё просто работает.
         </p>
       </Card>
     </div>

     {/* ВТОРУЯ ПАРА: КАСКАД И ГЕОМАРШРУТИЗАЦИЯ (Новый блок) */}
     <div className="grid md:grid-cols-2 gap-6">
       <Card className="p-8 border-border bg-card">
         <div className="text-sm font-semibold text-destructive uppercase tracking-wide mb-3">Проблема</div>
         <h3 className="text-2xl font-semibold mb-3">Устали постоянно выключать VPN?</h3>
         <p className="text-muted-foreground">
           Многие российские сайты, банки и госуслуги блокируют доступ к обычным VPN. Приходится постоянно заходить в приложение и отключать соединение вручную.
         </p>
       </Card>
       <Card className="p-8 border-primary/30 bg-[image:var(--gradient-soft)] shadow-[var(--shadow-soft)]">
         <div className="text-sm font-semibold text-primary uppercase tracking-wide mb-3">Решение</div>
         <h3 className="text-2xl font-semibold mb-3">Умный Каскад</h3>
         <p className="text-muted-foreground">
           Выбирайте каскадные конфигурации! Наша геомаршрутизация сама определит трафик: откроет российские сайты напрямую на максимальной скорости, а зарубежные и заблокированные — автоматически направит через VPN.
         </p>
       </Card>
     </div>

   </div>
 </section>

 {/* HOW IT WORKS */}
 <section className="bg-[image:var(--gradient-soft)] py-20 md:py-28">
 <div className="container mx-auto px-6 max-w-5xl">
 <h2 className="text-3xl md:text-4xl font-bold text-center mb-3">Как это работает</h2>
 <p className="text-center text-muted-foreground mb-12">Никаких технических знаний не требуется</p>
 <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
 {[
 { n: "01", t: "Регистрируешься", d: "За 30 секунд по email" },
 { n: "02", t: "Получаешь доступ", d: "Мгновенно бесплатно на 7 дней" },
 { n: "03", t: "Настраиваешь", d: "По понятной инструкции" },
 { n: "04", t: "Пользуешься", d: "Как обычно, без ограничений" },
 ].map((s) => (
 <Card key={s.n} className="p-6 bg-card border-border hover:shadow-[var(--shadow-soft)] transition-[var(--transition-smooth)]">
 <div className="text-3xl font-bold bg-[image:var(--gradient-primary)] bg-clip-text text-transparent mb-3">{s.n}</div>
 <h3 className="font-semibold mb-1">{s.t}</h3>
 <p className="text-sm text-muted-foreground">{s.d}</p>
 </Card>
 ))}
 </div>
 </div>
       {/* Альтернативный быстрый путь через Телеграм */}
      <div className="mt-10 max-w-3xl mx-auto px-4">
        <div className="p-5 rounded-2xl border border-primary/20 bg-primary/5 backdrop-blur flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
          <div className="flex flex-col gap-1">
            <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <span className="flex h-2 w-2 rounded-full bg-[#24A1DE] animate-pulse" />
              Быстрее через мессенджер?
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Не хотите регистрироваться по почте? Запустите нашего Telegram-бота. 
              Он автоматически создаст аккаунт в 1 клик и откроет Личный кабинет прямо внутри Telegram.
            </p>
          </div>
          <Button 
            size="sm" 
            className="w-full sm:w-auto bg-[#24A1DE] hover:bg-[#24A1DE]/90 text-white border-none shrink-0"
            onClick={() => window.open('https://t.me/CompanyVPN_bot', '_blank')}
          >
            Открыть в Telegram
          </Button>
        </div>
      </div>

 </section>

 {/* FEATURES */}
 <section className="container mx-auto px-6 py-20 md:py-28 max-w-6xl">
 <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">Что внутри</h2>
 <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
 {[
 { icon: Rocket, t: "Высокая скорость", d: "Видео без лагов и буферизации" },
 { icon: Globe, t: "Популярные сервисы", d: "YouTube, Telegram, Instagram и др." },
 { icon: Lock, t: "Защита данных", d: "Шифрование трафика" },
 { icon: Smartphone, t: "Все устройства", d: "iOS, Android, Windows, Mac, Роутер" },
 { icon: Settings, t: "Простая настройка", d: "Всего 2 минуты" },
 { icon: ShieldCheck, t: "Приватность", d: "Мы не храним ваши логи" },
 ].map((f) => (
 <Card key={f.t} className="p-6 border-border hover:border-primary/40 hover:shadow-[var(--shadow-soft)] transition-[var(--transition-smooth)]">
 <div className="h-11 w-11 rounded-xl bg-secondary grid place-items-center mb-4">
 <f.icon className="h-5 w-5 text-primary" />
 </div>
 <h3 className="font-semibold mb-1">{f.t}</h3>
 <p className="text-sm text-muted-foreground">{f.d}</p>
 </Card>
 ))}
 </div>
 </section>

 {/* SOCIAL PROOF */}
 <section className="bg-[image:var(--gradient-soft)] py-20 md:py-28">
 <div className="container mx-auto px-6 max-w-5xl text-center">
 <h2 className="text-3xl md:text-4xl font-bold mb-3">Уже используют тысячи пользователей</h2>
 <p className="text-muted-foreground mb-12">Что говорят клиенты</p>
 <div className="grid md:grid-cols-3 gap-5">
 {[
 "Снова работает YouTube без тормозов",
 "Телеграм летает",
 "Подключился за 2 минуты",
 ].map((q, i) => (
 <Card key={i} className="p-6 bg-card text-left">
 <div className="flex gap-0.5 mb-3 text-accent">
 {"★★★★★".split("").map((s, j) => <span key={j}>{s}</span>)}
 </div>
 <p className="text-foreground">"{q}"</p>
 </Card>
 ))}
 </div>
 </div>
 </section>

 {/* FINAL CTA — НИЖНЯЯ КНОПКА ССЫЛАЕТСЯ НА /REGISTER */}
 <section className="container mx-auto px-6 py-24 md:py-32">
 <Card className="p-12 md:p-20 text-center bg-[image:var(--gradient-primary)] border-0 shadow-[var(--shadow-elegant)] text-primary-foreground">
 <h2 className="text-3xl md:text-5xl font-bold text-primary-foreground mb-4">
 Подключись и пользуйся без ограничений
 </h2>
 <p className="text-primary-foreground/80 text-lg mb-8 max-w-xl mx-auto">
 Тысячи пользователей уже наслаждаются стабильным доступом. Присоединяйтесь.
 </p>
 <Button size="lg" variant="secondary" className="shadow-lg" asChild>
 <Link to="/register">
 Начать сейчас <ArrowRight className="ml-1 h-4 w-4" />
 </Link>
 </Button>
 </Card>
 </section>

 {/* ЮРИДИЧЕСКИЙ ФУТЕР */}
 <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground space-y-4 relative z-20">
 <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground/80 font-medium px-4">
 <UserAgreementModal>
 <span className="cursor-pointer hover:text-primary transition-colors">Пользовательское соглашение</span>
 </UserAgreementModal>
 
 <PrivacyPolicyModal>
 <span className="cursor-pointer hover:text-primary transition-colors">Политика конфиденциальности</span>
 </PrivacyPolicyModal>
 
 <DataConsentModal>
 <span className="cursor-pointer hover:text-primary transition-colors">Согласие на обработку данных</span>
 </DataConsentModal>
 
 <RefundPolicyModal>
 <span className="cursor-pointer hover:text-primary transition-colors">Политика возвратов</span>
 </RefundPolicyModal>
 
 <AcceptableUsePolicyModal>
 <span className="cursor-pointer hover:text-primary transition-colors">Правила использования</span>
 </AcceptableUsePolicyModal>
 </div>
 <p className="text-[11px] text-muted-foreground/60 font-mono">
 &copy; {new Date().getFullYear()} Company. Все права защищены.
 </p>
 </footer>

{/* ВСПЛЫВАЮЩЕЕ ОКНО COOKIE & ПОЛИТИКИ (COOKIE BANNER) */}
{showCookieBanner && (
  <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 animate-in slide-in-from-bottom-5 duration-300">
    <Card className="p-4 bg-card/95 backdrop-blur-md border border-border/80 shadow-[var(--shadow-elegant)] rounded-xl flex flex-col gap-3">
      <p className="text-xs text-muted-foreground leading-relaxed text-left">
        Продолжая использовать наш сайт, вы принимаете{" "}
        <PrivacyPolicyModal>
          <span className="text-primary font-semibold hover:underline cursor-pointer">
            политику конфиденциальности
          </span>
        </PrivacyPolicyModal>{" "}
        и даете{" "}
        <CookiePolicyModal>
          <span className="text-primary font-semibold hover:underline cursor-pointer">
            согласие на обработку файлов cookie
          </span>
        </CookiePolicyModal>
        , которые обеспечивают быструю и удобную работу сайта.
       </p>
       <div className="flex justify-end">
         <Button 
           onClick={handleAcceptCookies}
           size="sm"
           className="bg-[image:var(--gradient-primary)] text-white text-xs font-semibold h-8 rounded-lg border-none px-4 hover:opacity-95 shadow-sm transition-all"
         >
           Принимаю
         </Button>
       </div>
     </Card>
   </div>
 )}
 </main>
 );
}
