import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ModalProps {
  children: React.ReactNode;
}

{/* ======================================================================
    1. МОДАЛЬНОЕ ОКНО: ПОЛЬЗОВАТЕЛЬСКОЕ СОГЛАШЕНИЕ (ПОЛНАЯ ВЕРСИЯ — ЧАСТЬ 1)
    ====================================================================== */}
export function UserAgreementModal({ children }: ModalProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl h-[80vh] flex flex-col rounded-xl bg-card border-border text-foreground shadow-[var(--shadow-elegant)] p-6 md:p-8 animate-in fade-in duration-200">
        <DialogHeader className="border-b border-border/60 pb-4 shrink-0">
          <DialogTitle className="text-xl font-bold tracking-tight">Пользовательское соглашение</DialogTitle>
          <div className="text-xs text-muted-foreground mt-1.5 space-y-0.5">
            <p>Версия 1.0</p>
            <p>Дата вступления в силу: 20 июня 2026 г.</p>
            <p>Последнее обновление: 20 июня 2026 г.</p>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4 mt-4">
          <div className="space-y-5 text-xs md:text-sm text-muted-foreground leading-relaxed pb-4">
            
            <div>
              <h4 className="font-bold text-foreground mb-1.5">1. Общие положения</h4>
              <p>Настоящее Пользовательское соглашение (далее — «Соглашение») регулирует отношения между компанией Shenzhen Lulitai Technology Co., LTD (далее — «Компания», «Мы») и пользователем сервиса Company (далее — «Пользователь»).</p>
              <p className="mt-1.5">Используя сайт, Telegram-бота или иные сервисы Company, Пользователь подтверждает, что ознакомился с настоящим Соглашением и принимает его условия в полном объеме.</p>
              <p className="mt-1.5">Если Пользователь не согласен с условиями настоящего Соглашением, он должен прекратить использование Сервиса.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">2. Описание Сервиса</h4>
              <p>Company предоставляет сервис защищенного сетевого подключения (Secure Network Connectivity Service), позволяющий пользователям получать доступ к выделенной сетевой инфраструктуре для обеспечения безопасного и стабильного подключения к сети Интернет.</p>
              <p className="mt-1.5">Компания вправе изменять функциональность Сервиса, добавлять новые возможности, проводить техническое обслуживание и обновления без предварительного уведомления, если это необходимо для обеспечения безопасности, стабильности или развития Сервиса.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">3. Регистрация учетной записи</h4>
              <p>Для использования отдельных функций Сервиса Пользователь должен создать учетную запись.</p>
              <p className="mt-1.5 font-semibold text-foreground">Регистрация может осуществляться:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>с использованием адреса электронной почты и пароля;</li>
                <li>посредством Telegram-бота.</li>
              </ul>
              <p className="mt-1.5 font-semibold text-foreground">Пользователь обязуется:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>предоставлять достоверную информацию;</li>
                <li>поддерживать актуальность своих данных;</li>
                <li>обеспечивать конфиденциальность своих учетных данных;</li>
                <li>незамедлительно сообщать Компании о случаях несанкционированного доступа к учетной записи.</li>
              </ul>
              <p className="mt-1.5">Пользователь несет ответственность за все действия, совершенные с использованием его учетной записи.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">4. Подписка и оплата</h4>
              <p>Доступ к отдельным функциям Сервиса предоставляется на условиях платной подписки.</p>
              <p className="mt-1">Стоимость подписки указывается на сайте или в Telegram-боте до момента оплаты.</p>
              <p className="mt-1">Оплата осуществляется через независимых платежных провайдеров.</p>
              <p className="mt-1">Компания не хранит данные банковских карт Пользователей.</p>
              <p className="mt-1">Если Пользователь оформляет подписку с автоматическим продлением, очередной платеж будет списываться автоматически до момента отмены подписки.</p>
              <p className="mt-1">Пользователь вправе отключить автоматическое продление в любое время до даты следующего списания.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">5. Возврат денещих средств</h4>
              <p>Пользователь вправе обратиться с запросом на возврат денежных средств в течение 14 календарных дней с момента оплаты.</p>
              <p className="mt-1.5 font-semibold text-foreground">Каждый запрос рассматривается индивидуально с учетом:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>фактического использования Сервиса;</li>
                <li>соблюдения условий настоящего Соглашения;</li>
                <li>характера обращения;</li>
                <li>требований применимого законодательства.</li>
              </ul>
              <p className="mt-1.5">Решение по каждому обращению принимается Компанией после рассмотрения всех обстоятельств.</p>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-1.5">6. Правила использования</h4>
              <p>Пользователь обязуется использовать Сервис исключительно законным способом.</p>
              <p className="mt-1.5 font-semibold text-foreground">Запрещается использовать Сервис для:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>нарушения законодательства;</li>
                <li>распространения вредоносного программного обеспечения;</li>
                <li>рассылки спама;</li>
                <li>проведения DDoS-атак;</li>
                <li>получения несанкционированного доступа к информационным системам;</li>
                <li>мошеннической деятельности;</li>
                <li>нарушения прав третьих лиц;</li>
                <li>иных противоправных действий.</li>
              </ul>
              <p className="mt-1.5">Компания вправе ограничить или прекратить предоставление Сервиса при выявлении подобных нарушений.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">7. Доступность Сервиса</h4>
              <p>Компания стремится обеспечивать максимально стабильную работу Сервиса, однако не гарантирует его непрерывную и бесперебойную работу.</p>
              <p className="mt-1.5 font-semibold text-foreground">Возможны:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>техническое обслуживание;</li>
                <li>обновление инфраструктуры;</li>
                <li>временные перебои;</li>
                <li>обстоятельства, не зависящие от Компании.</li>
              </ul>
              <p className="mt-1.5">Компания принимает разумные меры для скорейшего восстановления работоспособности Сервиса.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">8. Ограничение ответственности</h4>
              <p>Компания не несет ответственности за: невозможность использования Сервиса по причинам, не зависящим от Компании; действия третьих лиц; перебои в работе сети Интернет; работу оборудования или программного обеспечения Пользователя; косвенные убытки, упущенную выгоду или иные последствия использования либо невозможности использования Сервиса.</p>
              <p className="mt-1.5">Ответственность Компании ограничивается стоимостью оплаченного Пользователем периода подписки, если иное не предусмотрено применимым законодательством.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">9. Интеллектуальная собственность</h4>
              <p>Все права на программное обеспечение, сайт, Telegram-бота, дизайн, тексты, графические элементы, логотипы и иные материалы Сервиса принадлежат Компании либо используются на законных основаниях. Использование материалов Сервиса без письменного разрешения Компании запрещается.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">10. Приостановление и прекращение обслуживания</h4>
              <p>Компания вправе временно ограничить либо полностью прекратить предоставление Сервиса Пользователю в случаях: нарушения настоящего Соглашения; подозрения на мошенническую деятельность; использования Сервиса в противоправных целях; требований компетентных государственных органов; необходимости обеспечения безопасности инфраструктуры.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">11. Изменение условий</h4>
              <p>Компания вправе изменять настоящее Соглашение. Актуальная редакция публикуется на официальном сайте. Продолжение использования Сервиса после вступления изменений в силу означает согласие Пользователя с новой редакцией.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">12. Применимое право</h4>
              <p>Настоящее Соглашение регулируется законодательством, применимым к деятельности Компании, если иное не предусмотрено обязательными нормами законодательства страны проживания Пользователя. Стороны стремятся урегулировать все возникающие разногласия путем переговоров.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">13. Контактная информация</h4>
              <p>Company., LTD</p>
              <p>Country, Index, City, District</p>
              <p>Location</p>
              <p>Street</p>
              <p className="font-mono text-xs mt-0.5">E-mail: support@company.com</p>
            </div>

          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
{/* ======================================================================
    2. МОДАЛЬНОЕ ОКНО: ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ (ПОЛНАЯ ВЕРСИЯ — ЧАСТЬ 1)
    ====================================================================== */}
export function PrivacyPolicyModal({ children }: ModalProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl h-[80vh] flex flex-col rounded-xl bg-card border-border text-foreground shadow-[var(--shadow-elegant)] p-6 md:p-8 animate-in fade-in duration-200">
        <DialogHeader className="border-b border-border/60 pb-4 shrink-0">
          <DialogTitle className="text-xl font-bold tracking-tight">Политика конфиденциальности</DialogTitle>
          <div className="text-xs text-muted-foreground mt-1.5 space-y-0.5">
            <p>Версия 1.0</p>
            <p>Дата вступления в силу: 20 июня 2026 г.</p>
            <p>Последнее обновление: 20 июня 2026 г.</p>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4 mt-4">
          <div className="space-y-5 text-xs md:text-sm text-muted-foreground leading-relaxed pb-4">
            
            <div>
              <h4 className="font-bold text-foreground mb-1.5">1. Общие положения</h4>
              <p>Настоящая Политика конфиденциальности (далее — «Политика») определяет порядок сбора, использования, хранения и защиты персональных данных пользователей сервиса Company, предоставляемого компанией Company Co., LTD (далее — «Компания», «Мы»).</p>
              <p className="mt-1.5">Используя сайт, Telegram-бота and сервисы Company (далее — «Сервис»), пользователь подтверждает ознакомление с настоящей Политикой и выражает согласие с изложенными в ней условиями.</p>
              <p className="mt-1.5">Компания уважает право пользователей на конфиденциальность и принимает разумные организационные и технические меры для защиты персональных данных.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">2. Сведения о Компании</h4>
              <p><strong className="text-foreground font-semibold">Компания:</strong> Company Co., LTD</p>
              <p className="mt-1"><strong className="text-foreground font-semibold">Адрес:</strong> Address</p>
              <p className="mt-1"><strong className="text-foreground font-semibold">E-mail для связи:</strong> support@company.com</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">3. Какие данные мы собираем</h4>
              <p>При использовании Сервиса Компания может обрабатывать следующие категории данных:</p>
              
              <div className="mt-2 space-y-2">
                <p><strong className="text-foreground font-semibold">Регистрационные данные:</strong></p>
                <ul className="list-disc pl-5 space-y-0.5">
                  <li>адрес электронной почты;</li>
                  <li>пароль (в зашифрованном виде);</li>
                  <li>дата регистрации аккаунта.</li>
                </ul>

                <p className="pt-1"><strong className="text-foreground font-semibold">Данные Telegram (при регистрации или использовании Telegram-бота):</strong></p>
                <ul className="list-disc pl-5 space-y-0.5">
                  <li>Telegram ID;</li>
                  <li>имя пользователя Telegram (если доступно);</li>
                  <li>информация, необходимая для работы бота.</li>
                </ul>

                <p className="pt-1"><strong className="text-foreground font-semibold">Платежная информация:</strong></p>
                <p>Компания хранит сведения о совершенных платежах, включая: дату платежа, сумму, валюту, идентификатор транзакции, статус платежа. Компания не хранит данные банковских карт, CVV-коды или иные платежные реквизиты. Обработка платежей осуществляется независимыми платежными провайдерами.</p>

                <p className="pt-1"><strong className="text-foreground font-semibold">Техническая информация (может собираться автоматически):</strong></p>
                <ul className="list-disc pl-5 space-y-0.5">
                  <li>IP-адрес;</li>
                  <li>тип браузера;</li>
                  <li>тип устройства;</li>
                  <li>версия операционной системы;</li>
                  <li>язык интерфейса;</li>
                  <li>дата и время обращения;</li>
                  <li>технические журналы работы Сервиса;</li>
                  <li>сведения, необходимые для диагностики ошибок и обеспечения безопасности.</li>
                </ul>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">4. Для чего используются данные</h4>
              <p>Персональные данные используются исключительно для следующих целей:</p>
              <ul className="list-disc pl-5 space-y-0.5 mt-1">
                <li>регистрации и обслуживания учетной записи;</li>
                <li>предоставления сервиса защищенного сетевого подключения;</li>
                <li>обработки платежей и подписок;</li>
                <li>автоматического продления подписки;</li>
                <li>технической поддержки пользователей;</li>
                <li>обеспечения безопасности инфраструктуры;</li>
                <li>предотвращения мошенничества и злоупотреблений;</li>
                <li>анализа работы сайта и улучшения качества обслуживания;</li>
                <li>исполнения требований применимого законодательства.</li>
              </ul>
              <p className="mt-1.5">Компания придерживается принципа минимизации данных и не собирает информацию, не связанную с предоставлением Сервиса.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">5. Cookies и аналитика</h4>
              <p>Сайт использует файлы Cookie для: авторизации пользователей, сохранения пользовательских настроек, обеспечения корректной работы сайта, анализа посещаемости. Также используется сервис Google Analytics для получения обезличенной статистики использования сайта. Пользователь может ограничить использование Cookie через настройки своего браузера, однако это может повлиять на работу отдельных функций сайта.</p>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-1.5">6. Передача данных третьим лицам</h4>
              <p>Компания не продает и не передает персональные данные пользователей третьим лицам в коммерческих целях.</p>
              <p className="mt-1.5 font-semibold text-foreground">Передача данных возможна только:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>платежным провайдерам при обработке платежей;</li>
                <li>поставщикам облачной инфраструктуры;</li>
                <li>поставщикам аналитических сервисов;</li>
                <li>при наличии законного требования государственных органов;</li>
                <li>в иных случаях, необходимых для предоставления Сервиса.</li>
              </ul>
              <p className="mt-1.5">Все партнеры обязаны соблюдать применимые требования по защите информации.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">7. Международная обработка данных</h4>
              <p>Поскольку Компания осуществляет международную деятельность, персональные данные могут обрабатываться на серверах, расположенных в различных странах. Используя Сервис, пользователь соглашается с возможной трансграничной обработкой данных, необходимой для предоставления услуг.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">8. Хранение данных</h4>
              <p>Компания хранит персональные данные только в течение срока, необходимого для достижения целей обработки.</p>
              <div className="mt-2 border border-border rounded-lg overflow-hidden bg-background/50 max-w-md">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/50 font-bold text-foreground">
                      <th className="p-2 border-r border-border">Данные</th>
                      <th className="p-2">Срок хранения</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border/60">
                      <td className="p-2 border-r border-border font-semibold text-foreground">Email</td>
                      <td className="p-2">Пока существует аккаунт</td>
                    </tr>
                    <tr className="border-b border-border/60">
                      <td className="p-2 border-r border-border font-semibold text-foreground">Telegram ID</td>
                      <td className="p-2">Пока существует аккаунт</td>
                    </tr>
                    <tr className="border-b border-border/60">
                      <td className="p-2 border-r border-border font-semibold text-foreground">История платежей</td>
                      <td className="p-2">В соответствии с требованиями законодательства и бухгалтерского учета</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-border font-semibold text-foreground">Технические журналы</td>
                      <td className="p-2">До 12 месяцев</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs">После прекращения необходимости обработки данные удаляются либо обезличиваются, если иное не требуется законодательством.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">9. Безопасность данных</h4>
              <p>Компания принимает разумные организационные и технические меры для защиты информации от несанкционированного доступа, изменения, утраты, раскрытия или уничтожения. Несмотря на принимаемые меры безопасности, ни одна система передачи данных через Интернет не может гарантировать абсолютную защиту информации.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">10. Права пользователя</h4>
              <p>Пользователь вправе: запросить информацию о своих персональных данных; запросить исправление неточных данных; запросить удаление аккаунта; отказаться от получения информационных сообщений (если применимо); обратиться в Компанию по вопросам обработки персональных данных.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">11. Удаление аккаунта</h4>
              <p>Пользователь вправе в любое время обратиться с запросом на удаление учетной записи. После удаления аккаунта персональные данные удаляются либо продолжают храниться исключительно в случаях, когда такое хранение требуется законодательством или необходимо для исполнения договорных обязательств.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">12. Изменение Политики</h4>
              <p>Компания вправе вносить изменения в настоящую Политику. Актуальная редакция всегда публикуется на официальном сайте. Продолжение использования Сервиса после публикации новой редакции означает согласие пользователя с внесенными изменениями.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">13. Контактная информация</h4>
              <p>По всем вопросам, связанным с настоящей Политикой или обработкой персональных данных, пользователь может обратиться:</p>
              <p className="mt-1 font-semibold text-foreground">Company Co., LTD</p>
              <p className="font-mono text-xs">E-mail: support@company.com</p>
            </div>

          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
{/* ======================================================================
    3. МОДАЛЬНОЕ ОКНО: СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ (ПОЛНАЯ ВЕРСИЯ)
    ====================================================================== */}
export function DataConsentModal({ children }: ModalProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl h-[70vh] flex flex-col rounded-xl bg-card border-border text-foreground shadow-[var(--shadow-elegant)] p-6 md:p-8 animate-in fade-in duration-200">
        <DialogHeader className="border-b border-border/60 pb-4 shrink-0">
          <DialogTitle className="text-xl font-bold tracking-tight">Согласие на обработку персональных данных</DialogTitle>
          <div className="text-xs text-muted-foreground mt-1.5 space-y-0.5">
            <p>Версия 1.0</p>
            <p>Дата вступления в силу: 20 июня 2026 г.</p>
            <p>Последнее обновление: 20 июня 2026 г.</p>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4 mt-4">
          <div className="space-y-4 text-xs md:text-sm text-muted-foreground leading-relaxed pb-4">
            <p>
              Настоящим, регистрируясь на сайте, оформляя подписку, используя Telegram-бота или иным образом начиная использование сервиса Company, я подтверждаю, что:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>ознакомился(ась) с Политикой конфиденциальности, Политикой в отношении обработки персональных данных и Пользовательским соглашением;</li>
              <li>понимаю цели обработки моих персональных данных;</li>
              <li>добровольно предоставляю Компании свои персональные данные;</li>
              <li>даю согласие на их обработку в объеме, необходимом для предоставления Сервиса.</li>
            </ul>

            <p className="font-semibold text-foreground pt-1">Я подтверждаю согласие на обработку следующих данных:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>адрес электронной почты;</li>
              <li>Telegram ID (при использовании Telegram);</li>
              <li>информации о платежах;</li>
              <li>технических данных, связанных с использованием Сервиса;</li>
              <li>файлов Cookie в соответствии с Политикой использования Cookie.</li>
            </ul>

            <p className="font-semibold text-foreground pt-1">Персональные данные могут использоваться для:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>регистрации и обслуживания учетной записи;</li>
              <li>предоставления сервиса защищенного сетевого подключения;</li>
              <li>обработки платежей;</li>
              <li>автоматического продления подписки;</li>
              <li>технической поддержки;</li>
              <li>обеспечения безопасности;</li>
              <li>предотвращения мошенничества;</li>
              <li>анализа работы сайта и улучшения качества обслуживания;</li>
              <li>исполнения требований законодательства.</li>
            </ul>

            <p className="pt-1">
              Я понимаю, что мои персональные данные могут обрабатываться с использованием автоматизированных средств, а также могут передаваться поставщикам инфраструктуры, платежным провайдерам и иным партнерам исключительно в объеме, необходимом для предоставления Сервиса.
            </p>
            <p>
              Я также понимаю, что обработка персональных данных может осуществляться за пределами страны моего проживания, если это необходимо для функционирования Сервиса.
            </p>
            <p>
              Я вправе в любое время отозвать настоящее согласие, направив соответствующий запрос по адресу: 
              <span className="text-foreground font-mono font-medium ml-1">support@company.com</span>
            </p>
            <p className="italic pt-1 text-xs">
              Отзыв согласия не влияет на законность обработки данных, осуществленной до момента получения Компанией такого запроса.
            </p>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
{/* ======================================================================
    4. МОДАЛЬНОЕ ОКНО: ПОЛИТИКА ВОЗВРАТОВ
    ====================================================================== */}
export function RefundPolicyModal({ children }: ModalProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl h-[60vh] flex flex-col rounded-xl bg-card border-border text-foreground shadow-[var(--shadow-elegant)] p-6 md:p-8 animate-in fade-in duration-200">
        <DialogHeader className="border-b border-border/60 pb-4 shrink-0">
          <DialogTitle className="text-xl font-bold tracking-tight">Политика возвратов</DialogTitle>
          <div className="text-xs text-muted-foreground mt-1.5 space-y-0.5">
            <p>Версия 1.0</p>
            <p>Дата вступления в силу: 20 июня 2026 г.</p>
            <p>Последнее обновление: 20 июня 2026 г.</p>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4 mt-4">
          <div className="space-y-5 text-xs md:text-sm text-muted-foreground leading-relaxed pb-4">
            <div>
              <h4 className="font-bold text-foreground mb-1.5">1. Общие положения</h4>
              <p>Настоящая Политика возвратов регулирует порядок рассмотрения запросов на возврат денежных средств за использование сервиса Company, предоставляемого компанией Company Co., LTD.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">2. Запрос на возврат</h4>
              <p>Пользователь вправе обратиться с запросом на возврат денежных средств в течение 14 календарных дней с момента оплаты. Для подачи запроса необходимо обратиться по адресу электронной почты: <span className="text-foreground font-mono font-medium">support@company.com</span></p>
              <p className="mt-1.5 font-semibold text-foreground">В обращении рекомендуется указать:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>адрес электронной почты, использованный при регистрации;</li>
                <li>дату оплаты и сумму платежа;</li>
                <li>краткое описание причины обращения.</li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">3. Рассмотрение обращения и отказ</h4>
              <p>Каждый запрос рассматривается индивидуально. При принятии решения Компания учитывает фактическое использование Сервиса, его продолжительность, соблюдение Пользовательского соглашения и требования законодательства.</p>
              <p className="mt-1.5">Компания вправе отказать в возврате, если Сервис использовался с нарушением Пользовательского соглашения, запрос носит мошеннический характер или имеются признаки злоупотребления.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">4. Способ возврата и контакты</h4>
              <p>При положительном решении возврат осуществляется тем же способом оплаты, которым был произведен первоначальный платеж, если это технически возможно. Срок зачисления зависит от провайдера и банка Пользователя. Контакты: <span className="text-foreground font-mono font-medium">support@company.com</span></p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
{/* ======================================================================
    5. МОДАЛЬНОЕ ОКНО: ПРАВИЛА ДОПУСТИМОГО ИСПОЛЬЗОВАНИЯ (ПОЛНАЯ ВЕРСИЯ)
    ====================================================================== */}
export function AcceptableUsePolicyModal({ children }: ModalProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl h-[70vh] flex flex-col rounded-xl bg-card border-border text-foreground shadow-[var(--shadow-elegant)] p-6 md:p-8 animate-in fade-in duration-200">
        <DialogHeader className="border-b border-border/60 pb-4 shrink-0">
          <DialogTitle className="text-xl font-bold tracking-tight">Правила допустимого использования</DialogTitle>
          <div className="text-xs text-muted-foreground mt-1.5 space-y-0.5">
            <p>Версия 1.0</p>
            <p>Дата вступления в силу: 20 июня 2026 г.</p>
            <p>Последнее обновление: 20 июня 2026 г.</p>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4 mt-4">
          <div className="space-y-5 text-xs md:text-sm text-muted-foreground leading-relaxed pb-4">
            <div>
              <h4 className="font-bold text-foreground mb-1.5">1. Общие положения</h4>
              <p>Настоящие Правила определяют допустимые способы использования сервиса защищенного сетевого подключения Company. Используя Сервис, Пользователь соглашается соблюдать настоящие Правила.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">2. Разрешенное использование</h4>
              <p>Пользователь вправе использовать Сервис для законного доступа к сети Интернет, защиты сетевого соединения и иных целей, не противоречащих настоящим Правилам и применимому законодательству.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">3. Запрещенные действия</h4>
              <p>Запрещается использовать Сервис для:</p>
              <ul className="list-disc pl-5 space-y-0.5 mt-1">
                <li>нарушения законодательства;</li>
                <li>распространения вредоносного программного обеспечения;</li>
                <li>организации DDoS-атак;</li>
                <li>несанкционированного доступа к компьютерным системам;</li>
                <li>фишинга;</li>
                <li>мошенничества;</li>
                <li>рассылки спама;</li>
                <li>распространения вирусов;</li>
                <li>нарушения авторских и иных прав третьих лиц;</li>
                <li>вмешательства в работу сетевой инфраструктуры;</li>
                <li>иных противоправных действий.</li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">4. Меры реагирования</h4>
              <p>При выявлении нарушений Компания вправе:</p>
              <ul className="list-disc pl-5 space-y-0.5 mt-1">
                <li>временно ограничить доступ к Сервису;</li>
                <li>приостановить действие подписки;</li>
                <li>заблокировать учетную запись;</li>
                <li>отказать в дальнейшем предоставлении услуг;</li>
                <li>передать информацию компетентным органам в случаях, предусмотренных законодательством.</li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">5. Ограничение ответственности</h4>
              <p>Компания самостоятельно определяет достаточность оснований для применения мер, предусмотренных настоящими Правила. Решения принимаются исходя из необходимости обеспечения безопасности Сервиса, защиты пользователей и соблюдения законодательства.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">6. Изменение Правил</h4>
              <p>Компания вправе изменять настоящие Правила. Новая редакция публикуется на официальном сайте.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">7. Контакты</h4>
              <p className="font-semibold text-foreground">Company Co., LTD</p>
              <p className="font-mono text-xs text-foreground mt-0.5">support@company.com</p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
{/* ======================================================================
    6. МОДАЛЬНОЕ ОКНО: ПОЛИТИКА ИСПОЛЬЗОВАНИЯ COOKIE 
    ====================================================================== */}
export function CookiePolicyModal({ children }: ModalProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl h-[55vh] flex flex-col rounded-xl bg-card border-border text-foreground shadow-[var(--shadow-elegant)] p-6 md:p-8 animate-in fade-in duration-200">
        <DialogHeader className="border-b border-border/60 pb-4 shrink-0">
          <DialogTitle className="text-xl font-bold tracking-tight">Политика использования Cookie</DialogTitle>
          <div className="text-xs text-muted-foreground mt-1.5 space-y-0.5">
            <p>Версия 1.0</p>
            <p>Дата вступления в силу: 20 июня 2026 г.</p>
            <p>Последнее обновление: 20 июня 2026 г.</p>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4 mt-4">
          <div className="space-y-5 text-xs md:text-sm text-muted-foreground leading-relaxed pb-4">
            <div>
              <h4 className="font-bold text-foreground mb-1.5">1. Что такое Cookie</h4>
              <p>Cookie — это небольшие текстовые файлы, сохраняемые браузером пользователя при посещении сайта. Они помогают обеспечить корректную работу сайта, повысить удобство использования и получать статистическую информацию.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">2. Какие Cookie используются</h4>
              <p>Сайт может использовать следующие категории Cookie:</p>
              <ul className="list-disc pl-5 space-y-2 mt-1.5">
                <li><strong className="text-foreground font-semibold">Обязательные:</strong> Необходимы для работы сайта, авторизации и обеспечения безопасности.</li>
                <li><strong className="text-foreground font-semibold">Функциональные:</strong> Позволяют сохранять пользовательские настройки и предпочтения.</li>
                <li><strong className="text-foreground font-semibold">Аналитические:</strong> Используются для анализа посещаемости сайта и улучшения качества работы Сервиса. Для аналитики может использоваться Google Analytics.</li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">3. Управление Cookie</h4>
              <p>Пользователь может изменить настройки использования Cookie через параметры своего браузера. Отключение отдельных Cookie может повлиять на корректную работу некоторых функций сайта.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">4. Изменение Политики</h4>
              <p>Компания вправе обновлять настоящую Политику. Актуальная редакция публикуется на официальном сайте.</p>
            </div>

            <div>
              <h4 className="font-bold text-foreground mb-1.5">5. Контакты</h4>
              <p className="font-mono text-xs text-foreground">support@company.com</p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
