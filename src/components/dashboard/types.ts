export interface CartItem {
  id: string;
  subscription_id?: number;
  title: string;
  label: string;
  price: number;
  quantity: number;
}

export interface TariffOption {
  label: string;
  price: number;
  badge: string | null;
  popular: boolean;
}

export interface Tariff {
  title: string;
  description: string;
  limitGb: number;
  options: TariffOption[];
}

export interface ConnectionProtocolInfo {
  id: string;
  title: string;
  description: string;
  apps: string[];
}

export interface ConnectionSlot {
  id: string;
  protocol: string;
  status: "active" | "inactive";
  trafficGB: number;
}
