// SupportTab.tsx
import React, { useState } from "react";

type Item = {
  title: string;
  content: string;
};

const faqData: Item[] = [
  {
    title: "Почему не подключается VPN?",
    content: "Проверьте порт, firewall и статус сервера.",
  },
  {
    title: "Скорость низкая",
    content: "Попробуйте сменить сервер или протокол.",
  },
];

export default function SupportTab() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div>
      <h2>Support</h2>

      {faqData.map((item, index) => (
        <div key={index}>
          <button onClick={() => toggle(index)}>
            {item.title}
          </button>

          {openIndex === index && (
            <div>{item.content}</div>
          )}
        </div>
      ))}
    </div>
  );
}

