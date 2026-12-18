import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, ArrowRight } from "lucide-react";
import { Tariff } from "./types";

interface TariffsTabProps {
  tariffs: Tariff[];
  onTariffSelect: (title: string, label: string, price: number) => void;
}

export function TariffsTab({ tariffs, onTariffSelect }: TariffsTabProps) {
  return (
    <div>
      <div className="p-4 px-6 mb-8 bg-emerald-50/50 border border-emerald-200/60 rounded-xl flex items-center gap-3 shadow-sm">
        <p className="margin-0 text-emerald-800 text-sm font-medium leading-relaxed">
          Для тестирования тарифа предоставляется <strong className="font-bold text-emerald-900">7 дней бесплатного пользования</strong>.
        </p>
      </div>
      <h3 className="text-lg font-bold text-foreground tracking-tight mb-6 px-1">Выберите подходящий период для продления</h3>
      <div className="flex flex-col gap-8">
        {tariffs.map((tariff, tIdx) => (
          <Card key={tIdx} className="p-6 md:p-8 bg-card border border-border shadow-[var(--shadow-elegant)] rounded-xl">
            <h4 className="text-xl font-bold text-foreground tracking-tight">{tariff.title}</h4>
            <p className="text-sm text-muted-foreground mt-1 mb-6 max-w-2xl leading-relaxed text-balance">{tariff.description}</p>
            <div className="grid gap-4 relative" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))' }}>
              {tariff.options.map((opt, oIdx) => (
                <div key={oIdx} className={`relative p-5 rounded-xl flex flex-col justify-between transition-all duration-300 ${opt.popular ? 'border-2 border-primary bg-background shadow-[var(--shadow-elegant)] scale-[1.01]' : 'border border-border bg-background/40'}`}>
                  {opt.badge && (
                    <div className="absolute -top-3 left-4 z-20">
                      <span className="text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm" style={{ backgroundImage: 'var(--gradient-primary)', display: 'inline-block' }}>{opt.badge}</span>
                    </div>
                  )}
                  <div className="mb-5">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${opt.popular ? 'text-primary' : 'text-muted-foreground'}`}>{opt.label}</span>
                      {opt.popular && <Check className="h-4 w-4 text-primary" />}
                    </div>
                    <div className="mt-1.5 flex items-baseline text-foreground">
                      <span className="text-2xl font-bold">{opt.price}₽</span>
                      <span className="text-muted-foreground text-sm ml-1">/мес</span>
                    </div>
                  </div>
                  <Button onClick={() => onTariffSelect(tariff.title, opt.label, opt.price)} size="lg" className={`w-full font-medium h-10 flex items-center justify-center gap-1 text-sm text-white ${opt.popular ? 'bg-[image:var(--gradient-primary)] hover:opacity-90' : 'border border-input bg-background text-foreground hover:bg-accent'}`}>
                    Подключить <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
