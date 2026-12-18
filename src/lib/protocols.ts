import { ConnectionProtocolInfo } from "@/components/dashboard/types";

export const protocols: ConnectionProtocolInfo[] = [
  {
    id: "vless",
    title: "Каскадный VLESS",
    description: "Лучше подходит для телефонов.",
    apps: ["Hiddify", "Happ"],
  },
  {
    id: "hysteria2",
    title: "Каскадная Hysteria2",
    description: "Также отличное решение для телефонов.",
    apps: ["Hiddify", "Happ"],
  },
  {
    id: "amneziawg",
    title: "AmneziaWG 2.0",
    description:
      "Для приложений AmneziaVPN, AmneziaWG для всех операционных систем.",
    apps: [],
  },
  {
    id: "sstp",
    title: "SSTP",
    description:
      "Для маршрутизаторов, Windows (нативно) и SSTP клиентов на iOS/Android.",
    apps: [],
  },
];

