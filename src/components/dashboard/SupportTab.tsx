import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function SupportTab() {
  // Состояния для новых статей (управление открытием/закрытием)
  const [isVlessHysteriaOpen, setIsVlessHysteriaOpen] = useState(false);
  const [isAmneziaOpen, setIsAmneziaOpen] = useState(false);
  const [isSstpOpen, setIsSstpOpen] = useState(false);

  // Состояния для существующих статей
  const [isCascadeOpen, setIsCascadeOpen] = useState(false);
  const [isDirectOpen, setIsDirectOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isSpyOpen, setIsSpyOpen] = useState(false);

  return (
    <Card className="p-6 md:p-8 bg-card border-border shadow-[var(--shadow-elegant)] rounded-xl">
      <h3 className="text-xl font-bold text-foreground tracking-tight mb-2">Служба поддержки пользователей</h3>
      <p className="text-sm text-muted-foreground mb-6">База знаний и прямая связь со специалистами Anonimium.</p>
      
      <div className="mb-8 flex flex-col gap-4">
        {/* НОВАЯ СТАТЬЯ 1: Как настроить каскадные или прямые Vless, hysteria2 */}
        <div className="border border-border rounded-xl overflow-hidden bg-background/30">
          <button onClick={() => setIsVlessHysteriaOpen(!isVlessHysteriaOpen)} className="w-full flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 transition-colors text-left">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-primary/10 text-primary rounded-lg text-xs font-bold">Настройка</span>
              <h4 className="text-sm font-bold text-foreground">Как настроить каскадные или прямые Vless, hysteria2 (Hiddify, Happ, Karing)</h4>
            </div>
            <span className="text-xs text-primary font-medium">{isVlessHysteriaOpen ? "Свернуть ▲" : "Читать статью ▼"}</span>
          </button>
          {isVlessHysteriaOpen && (
            <div className="p-5 border-t border-border bg-background/50 flex flex-col gap-5 text-xs md:text-sm text-muted-foreground leading-relaxed">
              <div>
                <h5 className="font-bold text-foreground mb-2">1. Hiddify</h5>
                <ul className="list-disc pl-4 flex flex-col gap-1">
                  <li>Скачайте на ваше устройство (телефон/ПК/ноутбук) приложение Hiddify. Для iOS чтобы оно появилось в AppStore нужно временно сменить страну учетной записи iCloud на США.</li>
                  <li>После получения конфигурации у нас на сайте во вкладке "Подключения" нажмите в появившемся окне "Копировать ссылку".</li>
                  <li>Откройте приложение Hiddify на своем устройстве. Нажмите на + в правом верхнем углу приложения. Появится всплывающее окошко с функцией добавления конфигураций. Выберите "Буфер обмена", конфигурация будет скопирована в приложение из буфера обмена и добавится автоматически. Если возникнет ошибка, такое бывает у Hiddify, закройте приложение и откройте вновь, повторите процедуру, конфигурация добавится. Далее нажмите кружок "Hi" для подключения. На iOS в процессе добавления конфигурации система спросит разрешение на добавление VPN профиля. Нажмите "Разрешить".</li>
                </ul>
              </div>
              
              <div className="pt-3 border-t border-border/40">
                <h5 className="font-bold text-foreground mb-2">2. Happ</h5>
                <ul className="list-disc pl-4 flex flex-col gap-1">
                  <li>Скачайте приложение Happ на ваше устройство.</li>
                  <li>После получения конфигурации у нас на сайте во вкладке "Подключения" нажмите в появившемся окне "Копировать ссылку".</li>
                  <li>В левом нижнем углу экрана нажмите кнопку "Из буфера". Конфигурация добавится из буфера обмена в приложение. Нажмите кнопку подключения в центре экрана приложения.</li>
                </ul>
              </div>

              <div className="pt-3 border-t border-border/40">
                <h5 className="font-bold text-foreground mb-2">3. Karing</h5>
                <ul className="list-disc pl-4 flex flex-col gap-1">
                  <li>Скачайте приложение Karing на ваше устройство. Для AppStore зарегистрированного в РФ приложение доступно без смены страны.</li>
                  <li>После получения конфигурации у нас на сайте во вкладке "Подключения" нажмите в появившемся окне "Копировать ссылку".</li>
                  <li>В приложении Karing выберите "Профили". В правом верхнем углу экрана нажмите на три вертикальные точки. В появившемся меню выберите "+ Добавить профиль".</li>
                  <li>В появившемся окне выберите "Импорт из буфера обмена". Вернитесь на два шага назад (в главное окно программы).</li>
                  <li>Нажмите на круглую кнопку внизу экрана для подключения.</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* НОВАЯ СТАТЬЯ 2: Как настроить AmneziaWG 2.0 */}
        <div className="border border-border rounded-xl overflow-hidden bg-background/30">
          <button onClick={() => setIsAmneziaOpen(!isAmneziaOpen)} className="w-full flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 transition-colors text-left">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-primary/10 text-primary rounded-lg text-xs font-bold">Настройка</span>
              <h4 className="text-sm font-bold text-foreground">Как настроить AmneziaWG 2.0</h4>
            </div>
            <span className="text-xs text-primary font-medium">{isAmneziaOpen ? "Свернуть ▲" : "Читать статью ▼"}</span>
          </button>
          {isAmneziaOpen && (
            <div className="p-5 border-t border-border bg-background/50 flex flex-col gap-2 text-xs md:text-sm text-muted-foreground leading-relaxed">
              <ul className="list-disc pl-4 flex flex-col gap-1.5">
                <li>Скачайте на ваше устройство (телефон/ПК/ноутбук) приложение AmneziaVPN. Для iOS чтобы оно появилось в AppStore нужно временно сменить страну учетной записи iCloud на США.</li>
                <li>После получения конфигурации у нас на сайте во вкладке "Подключения" нажмите в появившемся окне "Скопировать весь текст конфигурации".</li>
                <li>Откройте приложение AmneziaVPN и нажмите на "+".</li>
                <li>Сверху окна в приложении вы увидите поле "Вставьте ключ, добавьте файл конфигурации или отсканируйте QR-код". Вставьте текст конфигурации из буфера обмена прямо в это поле и нажмите на кнопку "Вставить" и затем кнопку "Продолжить".</li>
                <li>Нажмите на кнопку "Подключиться".</li>
                <li>Далее приложение вас вернет на главный экран, где в центре окна будет круглая кнопка с наименованием "Подключиться", нажмите на неё.</li>
              </ul>
            </div>
          )}
        </div>
        {/* НОВАЯ СТАТЬЯ 3: Как настроить SSTP */}
        <div className="border border-border rounded-xl overflow-hidden bg-background/30">
          <button onClick={() => setIsSstpOpen(!isSstpOpen)} className="w-full flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 transition-colors text-left">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-primary/10 text-primary rounded-lg text-xs font-bold">Настройка</span>
              <h4 className="text-sm font-bold text-foreground">Как настроить SSTP</h4>
            </div>
            <span className="text-xs text-primary font-medium">{isSstpOpen ? "Свернуть ▲" : "Читать статью ▼"}</span>
          </button>
          {isSstpOpen && (
            <div className="p-5 border-t border-border bg-background/50 flex flex-col gap-5 text-xs md:text-sm text-muted-foreground leading-relaxed">
              <p>Протокол SSTP наиболее удобен для подключения персональных компьютеров и ноутбуков на Windows, а так же маршрутизаторов. Но возможно и подключение на телефонах. Рассмотрим все варианты ниже.</p>
              
              <div className="pt-3 border-t border-border/40">
                <h5 className="font-bold text-foreground mb-2">1. ПК на Windows</h5>
                <ul className="list-disc pl-4 flex flex-col gap-1">
                  <li>Щелкните правой кнопкой мыши по иконке компьютера в правом нижнем углу на панели задачи выберите "Параметры сети и интернета". На версиях ОС Windows более ранних, чем Windows 11 открытие раздела VPN подключений может открываться иначе в настройках сети.</li>
                  <li>Щелкните на VPN (добавление, подключение, управление) и там "Добавить VPN".</li>
                  <li>Имя подключения: можно назвать как угодно.</li>
                  <li>Имя или адрес сервера: возьмите его из своей конфигурации на сайте в поле "Hostname (сервер)".</li>
                  <li>Тип VPN: выберите протокол SSTP</li>
                  <li>Имя пользователя: возьмите его из своей конфигурации на сайте в поле "Login (username)".</li>
                  <li>Пароль: возьмите его из своей конфигурации на сайте в поле "Password".</li>
                  <li>Сохраните настройки.</li>
                  <li>Нажмите "Дополнительные параметры" соединения VPN. Там выберите пункт меню "Другие свойства VPN".</li>
                  <li>Во вкладке "Безопасность" убедитесь что стоит галочка у "Протокол Microsoft CHAP версии 2 (MS-CHAP v2)"</li>
                  <li>Во вкладке "Сеть" уберите галочку с "IP версии 6 (TCP/IPv6)". Нажмите "Ок" и вернитесь в главное меню VPN соединения.</li>
                  <li>Нажмите кнопку "Подключиться".</li>
                </ul>
              </div>

              <div className="pt-3 border-t border-border/40">
                <h5 className="font-bold text-foreground mb-2">2. Маршрутизатор (роутер)</h5>
                <p className="mb-2">На современных маршрутизаторах протокол SSTP часто поддерживается в стандартной прошивке, но его нужно включить в компонентах. В качестве примера приводится маршрутизатор Keenetic (NetCraze).</p>
                <ul className="list-disc pl-4 flex flex-col gap-1">
                  <li>Зайдите в Web конфигуратор вашего маршрутизатора (обычно это адрес типа http://192.168.1.1 в любом браузере).</li>
                  <li>Пройдите в меню "Управление", затем "Настройки системы" и там есть кнопка "Изменить набор компонентов".</li>
                  <li>Прокрутите вниз и увидите "Клиент SSTP VPN", установите его и перегрузите маршрутизатор.</li>
                  <li>После перезагрузки маршрутизатора откройте меню "Интернет", там "Другие подключения" и выберите "Добавить подключение".</li>
                  <li>Поставьте галочку на "Использовать для выхода в интернет".</li>
                  <li>Имя подключения любое.</li>
                  <li>Тип (Протокол): SSTP</li>
                  <li>Адрес сервера: возьмите его из своей конфигурации на сайте в поле "Hostname (сервер)".</li>
                  <li>Имя пользователя: возьмите его из своей конфигурации на сайте в поле "Login (username)".</li>
                  <li>Пароль: возьмите его из своей конфигурации на сайте в поле "Password".</li>
                  <li>Тип аутентификации оставьте "Авто".</li>
                  <li>Нажмите "Показать дополнительные настройки" и там в поле "Размер MTU" укажите 1300.</li>
                  <li>Сохраните конфигурацию и сдвиньте свитч (тумблер) на "Подключиться".</li>
                </ul>
              </div>

              <div className="pt-3 border-t border-border/40">
                <h5 className="font-bold text-foreground mb-2">3. iOS (iPhone или MacOS)</h5>
                <p className="mb-2">Для iPhone и MacOS бесплатного приложения для работы с протоколом SSTP нет. Есть платное приложение SSTP Connect. Оно доступно в том числе и с регистрацией iCloud в РФ. Стоит примерно от 240 до 260 рублей. Платеж один раз. Вот только чтобы заплатить за приложение, придется сменить страну регистрации на США и оплатить либо зарубежной картой, либо купить на Авито (или где-то еще) подарочный сертификат AppStore на примерно такую сумму. В этом основные неудобства. В остальном SSTP является самым стабильным VPN протоколом и имеет смысл преодолеть некоторые трудности для его подключения.</p>
                <p className="mb-2 font-medium text-foreground">Как только вы установите SSTP Connect на ваш iPhone или Mac, выполните следующие действия:</p>
                <ul className="list-disc pl-4 flex flex-col gap-1">
                  <li>Запустите приложение и нажмите на + в правом верхнем углу экрана.</li>
                  <li>Выберите "New Profile".</li>
                  <li>Protocol: SSTP</li>
                  <li>Description: название любое</li>
                  <li>Server: возьмите его из своей конфигурации на сайте в поле "Hostname (сервер)".</li>
                  <li>Hostname: повторите это же значение из поля Server.</li>
                  <li>Port: 443</li>
                  <li>TLS Server Verification: оставьте включенным</li>
                  <li>Method: Password</li>
                  <li>Username: возьмите его из своей конфигурации на сайте в поле "Login (username)".</li>
                  <li>Password: возьмите его из своей конфигурации на сайте в поле "Password".</li>
                  <li>IP version: выберите IPv4</li>
                  <li>Остальные параметры оставьте как есть (по умолчанию) и нажмите кнопку "Save".</li>
                  <li>Выберите свой профиль (тапните по нему 1 раз) и переведите свитч (тумблер) вправо (соединиться).</li>
                  <li>Когда будете добавлять конфигурацию система спросить разрешения добавить новый профиль VPN. Нажмите "Разрешить".</li>
                  <li>После этого необязательно запускать каждый раз SSTP Connect. Можно подключаться и стандартно: меню "Настройки", далее VPN и там подключиться. Убедитесь что галочка стоит напротив профиля SSTP Connect.</li>
                </ul>
              </div>

              <div className="pt-3 border-t border-border/40">
                <h5 className="font-bold text-foreground mb-2">4. Android</h5>
                <p className="mb-2">Для Андроид скачайте приложение Open SSTP Client</p>
                <ul className="list-disc pl-4 flex flex-col gap-1">
                  <li>В приложении Open SSTP Client есть две вкладки: Home и Settings</li>
                  <li>Во вкладке Home в поле Hostname: вставьте его из своей конфигурации на сайте из поля "Hostname (сервер)".</li>
                  <li>Username: возьмите его из своей конфигурации на сайте в поле "Login (username)".</li>
                  <li>Password: возьмите его из своей конфигурации на сайте в поле "Password".</li>
                  <li>Во вкладке Settings уберите свитч (тумблер) из поля "Use Custom DNS Server".</li>
                  <li>Остальные настройки можно оставить по умолчанию.</li>
                  <li>В основном окне передвиньте свитч (тумблер) после поля "Password" вправо для подключения.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
        {/* СТАТЬЯ 4: Что такое Каскад? */}
        <div className="border border-border rounded-xl overflow-hidden bg-background/30">
          <button onClick={() => setIsCascadeOpen(!isCascadeOpen)} className="w-full flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 transition-colors text-left">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-primary/10 text-primary rounded-lg text-xs font-bold">Инфо</span>
              <h4 className="text-sm font-bold text-foreground">Что такое Каскад?</h4>
            </div>
            <span className="text-xs text-primary font-medium">{isCascadeOpen ? "Свернуть ▲" : "Читать статью ▼"}</span>
          </button>
          {isCascadeOpen && (
            <div className="p-5 border-t border-border bg-background/50 flex flex-col gap-3.5 text-xs md:text-sm text-muted-foreground leading-relaxed">
              <p>Каскадный VPN - это наш ответ на просьбы клиентов. Все хотят, чтобы при заходе на российские сайты не нужно было отключаться от VPN. Сделать полноценную геомаршрутизацию прямо на телефоне невозможно. Она затрачивает массу процессорного ресурса и это не телефонное решение.</p>
              <p>Поэтому мы взяли два сервера: один в России, другой за рубежом и сделали эту геомаршрутизацию на российском сервере. Когда вы открываете российский сайт, то трафик идет напрямую. Когда вы открываете зарубежный сайт или заблокированный в России, то траффик идет через зарубежный сервер. На российском сервере стоит мощный "движок" который по специальным спискам GeoIP и GeoDomains и по специальным правилам определяет куда направить трафик.</p>
              <p>Это решение прекрасно работает на компьютерах/ноутбуках, но вот на телефонах, особенно на iPhone имеет недостаток. Некоторые приложения могут видеть VPN. Им все равно какой IP адрес у вас, российский или зарубежный. Они видят, что на телефоне поднят интерфейс VPN (при соединении) и сразу ничего не проверяя, пишут предупреждение о VPN. То есть, даже теоретически подключившись в российский офис по любому протоколу VPN одновременно нельзя пользоваться таким приложением.</p>
              <p>Чтобы вручную не отключать каждый раз VPN соединение, в iOS существует стандартное приложение "Правила", которое позволяет один раз настроить и включать/отключать VPN автоматически при загрузке или выгрузке слишком требовательного приложения.</p>
            </div>
          )}
        </div>
        {/* СТАТЬЯ 5: Что такое прямое VPN соединение? */}
        <div className="border border-border rounded-xl overflow-hidden bg-background/30">
          <button onClick={() => setIsDirectOpen(!isDirectOpen)} className="w-full flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 transition-colors text-left">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-primary/10 text-primary rounded-lg text-xs font-bold">Инфо</span>
              <h4 className="text-sm font-bold text-foreground">Что такое прямое VPN соединение?</h4>
            </div>
            <span className="text-xs text-primary font-medium">{isDirectOpen ? "Свернуть ▲" : "Читать статью ▼"}</span>
          </button>
          {isDirectOpen && (
            <div className="p-5 border-t border-border bg-background/50 flex flex-col gap-3.5 text-xs md:text-sm text-muted-foreground leading-relaxed">
              <p>Это соединение сразу с зарубежным VPN сервером. Перед посещением российских сайтов, которые ругаются на VPN, придется его отключать. Плюсом этого решения является то, что абсолютно весь трафик идет через зарубежный сервер без каких-либо ограничений. Если в каскадном варианте движок геомаршрутизации еще может ошибиться и направить трафик некорректно (в редких случаях), то в этом варианте ошибки исключены.</p>
            </div>
          )}
        </div>
        {/* СТАТЬЯ 3: Какую конфигурацию выбрать? */}
        <div className="border border-border rounded-xl overflow-hidden bg-background/30">
          <button onClick={() => setIsConfigOpen(!isConfigOpen)} className="w-full flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 transition-colors text-left">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-primary/10 text-primary rounded-lg text-xs font-bold">FAQ</span>
              <h4 className="text-sm font-bold text-foreground">Какую конфигурацию выбрать?</h4>
            </div>
            <span className="text-xs text-primary font-medium">{isConfigOpen ? "Свернуть ▲" : "Читать статью ▼"}</span>
          </button>
          {isConfigOpen && (
            <div className="p-5 border-t border-border bg-background/50 flex flex-col gap-4 text-xs md:text-sm text-muted-foreground leading-relaxed">
              <div className="p-3 bg-primary/5 rounded-xl border border-primary/20 text-foreground font-medium mb-2">
                Плюсом нашего решения является то, что вы можете использовать все эти варианты одновременно. Попробовать и выбрать для себя лучшее решение или же просто переключаться между ними.
              </div>
              <div>
                <strong className="text-orange-500 font-bold block text-sm mb-1.5">SSTP (прямое VPN подключение)</strong>
                <p>SSTP протокол маскируется под HTTPS трафик (обычный просмотр сайтов) и поддерживается в Microsoft Windows по-умолчанию. На нем работает весь корпоративный VPN, использующий решения Microsoft, поэтому ТСПУ Роскомнадзора боятся его резать, иначе могут загубить весь VPN вообще. Он очень удобен если у вас computer/ноутбук/планшет на Windows. Или если ваш маршрутизатор (роутер) на входе в офис или квартиру поддерживает SSTP протокол (все современные модели Keenetic).</p>
                <p className="mt-2">На телефонах на Android можно скачать приложение Open SSTP Client и настроить подключение. Для iOS процедура сложнее. В стандарте iOS не поддерживает SSTP соединения. Единственное приложение в AppStore, которое работает с этим протоколом - это SSTP Connect. Оно платное (примерно 226 рублей однократно). Но из плюсов протокола SSTP - это настоящий VPN протокол очень стабильный. Соединение на нем может быть подключено сутками без единого обрыва.</p>
              </div>
              <div className="pt-3 border-t border-border/40">
                <strong className="text-emerald-500 font-bold block text-sm mb-1.5">AmneziaWG 2.0 (прямое VPN подключение)</strong>
                <p>AmneziaWG 2.0 - это по сути обфусцированный WireGuard. ТСПУ научился блокировать обычный WireGuard, поэтому энтузиасты выпустили вторую версию этого протокола с еще более мощными параметрами обфускации, то есть более устойчивый к фильтрации. Это решение наиболее удобно для телефона, так как и для Android и для iOS есть бесплатные приложения AmneziaVPN, AmneziaWG и DefaultVPN. Но может использоваться и на ПК/ноутбуке, а так же можно настроить на маршрутизаторе типа Keenetic.</p>
              </div>
              <div className="pt-3 border-t border-border/40">
                <strong className="text-blue-500 font-bold block text-sm mb-1.5">VLESS (каскадное VPN подключение)</strong>
                <p>VLESS + xHTTP + TLS - лучшее решение для телефона. Этот режим превращает ваш VPN-трафик в посещение обычного безопасного сайта. Для провайдера или систем блокировки вы просто листаете интернет-страницу, а не используете VPN. Работает там, где всё остальное заблокировано; минимальный расход батареи смартфона.</p>
              </div>
              <div className="pt-3 border-t border-border/40">
                <strong className="text-purple-500 font-bold block text-sm mb-1.5">Hysteria2 + TLS (каскадное VPN подключение)</strong>
                <p>Hysteria2 - это самая высокая скорость на плохих линиях. Этот протокол агрессивно выжимает максимум из доступного канала на базе UDP, оптимизирует передачу данных, игнорирует мелкие потери пакетов и «проталкивает» информацию сквозь перегруженные сети. У него моментальная загрузку 4K-видео и стабильная связь при слабом сигнале LTE.</p>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* КОНТАКТЫ ПОДДЕРЖКИ */}
      <h4 className="text-sm font-bold text-foreground mb-3 mt-6">Не нашли ответ на вопрос?</h4>
      <div className="max-w-md flex flex-col gap-4">
        <div className="p-4 border border-border rounded-xl bg-background/40 flex items-center justify-between gap-4">
          <div>
            <h5 className="text-sm font-bold text-foreground">Поддержка в Telegram</h5>
            <p className="text-xs text-muted-foreground">Живой чат с ИИ ботом. Отвечает мгновенно 24/7</p>
          </div>
          <Button size="sm" className="bg-[#24A1DE] hover:bg-[#24A1DE]/90 text-white border-none shrink-0" onClick={() => window.open('https://t.me/Company_support_bot', '_blank')}>Открыть чат</Button>
        </div>
        <div className="p-4 border border-border rounded-xl bg-background/40 flex items-center justify-between gap-4">
          <div>
            <h5 className="text-sm font-bold text-foreground">Email поддержка</h5>
            <p className="text-xs text-muted-foreground">Для вопросов которые не смог решить ИИ</p>
          </div>
          <span className="text-xs md:text-sm font-mono text-foreground select-all">support@company.com</span>
        </div>
      </div>
    </Card>
  );
}
