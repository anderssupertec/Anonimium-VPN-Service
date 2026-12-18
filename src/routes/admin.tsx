import React, { useState, useEffect } from 'react';
import { createRoute } from '@tanstack/react-router';
import { Shield, UserMinus, Key, RefreshCw, XCircle, HardDrive, Smartphone, Monitor, Home, Calendar, Clock } from 'lucide-react';
import { Route as rootRoute } from './__root';

interface VPNConfig {
  id: number;
  protocol: string;
  vpn_username: string;
  total_used_mb: number;
  tariff_id: string;
  expires_at?: string; 
}

interface AdminUser {
  id: number;
  username: string;
  email: string;
  created_at: number; 
  credentials: VPNConfig[];
}

function AdminDashboard() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Функция для красивого перевода даты в формат ДД.ММ.ГГГГ с распознаванием статусов
  const formatDate = (timestampOrStr: number | string | undefined) => {
    if (!timestampOrStr) return 'Не указана';
    const val = String(timestampOrStr).trim();
    if (val === 'Не активирован') return 'Ожидает запуска';
    if (val === 'Не указана') return 'Не указана';
    
    const date = new Date(timestampOrStr);
    if (isNaN(date.getTime())) return val;
    return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const fetchAdminData = async () => {
    if (typeof window === 'undefined') return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users-with-creds');
      const data = await res.json();
      if (data.success) setUsers(data.users || []);
    } catch (err) { setMessage({ type: 'error', text: 'Ошибка бэкенда' }); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (typeof window !== 'undefined') fetchAdminData(); }, []);

  // Полное автоматическое распознавание любых цифровых артикулов тарифов
  const renderTariffBadge = (tariffId: string) => {
    const id = tariffId ? tariffId.trim().toLowerCase() : '';
    
    // 1. Определяем период подписки по последним цифрам кода
    let periodText = '';
    if (id.endsWith('01')) periodText = ' — 1 МЕСЯЦ';
    else if (id.endsWith('03')) periodText = ' — 3 МЕСЯЦА';
    else if (id.endsWith('12')) periodText = ' — 1 ГОД';

    // 2. Определяем категорию устройства по первой цифре или тексту
    if (id.startsWith('1') || id.includes('телефон')) {
      return (
        <span className="inline-flex items-center gap-1 text-[9px] bg-emerald-500/10 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-500/20 font-bold">
          <Smartphone className="h-2.5 w-2.5" /> 📱 ТЕЛЕФОН{periodText} (Код {id})
        </span>
      );
    } 
    else if (id.startsWith('2') || id.includes('компьютер') || id.includes('ноутбук')) {
      return (
        <span className="inline-flex items-center gap-1 text-[9px] bg-blue-500/10 text-blue-700 px-1.5 py-0.5 rounded border border-blue-500/20 font-bold">
          <Monitor className="h-2.5 w-2.5" /> 💻 ПК / НОУТБУК{periodText} (Код {id})
        </span>
      );
    } 
    else if (id.startsWith('3') || id.includes('дом')) {
      return (
        <span className="inline-flex items-center gap-1 text-[9px] bg-purple-500/10 text-purple-700 px-1.5 py-0.5 rounded border border-purple-500/20 font-bold">
          <Home className="h-2.5 w-2.5" /> 🏠 ДЛЯ ДОМА{periodText} (Код {id})
        </span>
      );
    }
    
    // Если проскочил старый текстовый формат
    return <span className="text-[9px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded border font-mono">📦 Тариф ID: {tariffId || 'Базовый'}</span>;
  };

  const handleDeleteConfig = async (configId: number, username: string, protocol: string) => {
    if (typeof window === 'undefined') return;
    if (!confirm(`Удалить конфигурацию ${protocol} (${username})? Она сотрется из базы и с ноды.`)) return;
    try {
      const res = await fetch('/api/admin/config/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configId, vpn_username: username }), 
      });
      const data = await res.json();
      if (data.success) { setMessage({ type: 'success', text: `Конфигурация ${protocol} успешно удалена.` }); fetchAdminData(); }
    } catch (err) { setMessage({ type: 'error', text: 'Ошибка сети при удалении' }); }
  };

  const handleDeleteUser = async (userId: number, username: string) => {
    if (typeof window === 'undefined') return;
    if (!confirm(`НАВСЕГДА удалить пользователя ${username} и ВСЕ его конфиги?`)) return;
    try {
      const res = await fetch('/api/admin/user/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (data.success) { setMessage({ type: 'success', text: `Пользователь ${username} успешно удален.` }); fetchAdminData(); }
    } catch (err) { setMessage({ type: 'error', text: 'Ошибка сети' }); }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 text-gray-800 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center border-b pb-4">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-blue-500" />
          <h1 className="text-xl font-bold">Панель супер-администратора</h1>
        </div>
        <button onClick={fetchAdminData} disabled={loading} className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg border bg-white shadow-sm hover:bg-gray-50 transition active:scale-95">
          <RefreshCw className={`h-4 w-4 text-gray-500 ${loading ? 'animate-spin' : ''}`} /> Обновить
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-lg flex items-center gap-3 border ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}

      <div className="border border-gray-200 bg-white rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 border-b font-semibold text-gray-600">
                <th className="p-4 w-12 text-center">ID</th>
                <th className="p-4">Пользователь & Дата Рег.</th>
                <th className="p-4">Активные конфигурации, Трафик, Тарифы и Срок окончания</th>
                <th className="p-4 w-24 text-center">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-gray-400">Загрузка структуры пользователей...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-gray-400">Зарегистрированных пользователей пока нет.</td></tr>
              ) : (
                users.map(user => (
                  <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 text-center font-mono text-gray-400">{user.id}</td>
                    <td className="p-4 space-y-1">
                      <div className="font-semibold text-gray-900">{user.email}</div>
                      <div className="text-[11px] text-gray-400 flex items-center gap-1 font-medium">
                        <Calendar className="h-3 w-3 text-gray-400 shrink-0" />
                        Рег: {typeof window !== 'undefined' ? formatDate(user.created_at) : 'Загрузка...'}                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-2">
                        {user.credentials.map((cred, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-4 px-3 py-2 rounded-md text-xs font-bold border bg-white border-gray-200 shadow-sm max-w-2xl">
                            <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                              <Key className="h-3 w-3 text-blue-500 flex-shrink-0" />
                              <span className="text-blue-600 font-bold whitespace-nowrap">{cred.protocol}</span>
                              <span className="text-gray-400 font-mono font-medium truncate">({cred.vpn_username})</span>

                              {renderTariffBadge(cred.tariff_id)}
                            </div>

                            <div className="flex items-center gap-3 flex-shrink-0">
                              {(() => {
                                const rawDate = cred.expires_at;
                                const isNotStarted = !rawDate || rawDate === 'Не активирован' || rawDate === 'Не указана';
                                
                                if (isNotStarted) {
                                  return (
                                    <span className="flex items-center gap-1 font-mono text-amber-700 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                      <Clock className="h-2.5 w-2.5 text-amber-500 animate-pulse" />
                                      Статус: Ожидает активации
                                    </span>
                                  );
                                }

                                // Безопасный перевод даты из ДД.ММ.ГГГГ в понятный для JavaScript формат ГГГГ-ММ-ДД
                                let safeDateStr = String(rawDate);
                                if (safeDateStr.includes('.')) {
                                  const parts = safeDateStr.split('.');
                                  if (parts.length === 3) {
                                    safeDateStr = `${parts[2]}-${parts[1]}-${parts[0]}`; 
                                  }
                                }

                                // Вычисляем, активен ли тариф прямо сейчас
                                const expireTime = new Date(safeDateStr).getTime();
                                const nowTime = new Date().getTime();
                                const isExpired = !isNaN(expireTime) && expireTime < nowTime;
                                
                                // Проверяем, триальный ли это тариф по коду тарифа
                                const regTime = new Date(user.created_at).getTime();
                                const isTrial = !isNaN(regTime) && !isNaN(expireTime) && ((expireTime - regTime) / (1000 * 60 * 60 * 24) <= 8);

                                if (isExpired) {
                                  return (
                                    <span className="flex items-center gap-1 font-mono text-red-700 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                      <XCircle className="h-2.5 w-2.5 text-red-500" />
                                      Истёк: {formatDate(rawDate)}
                                    </span>
                                  );
                                }

                                return (
                                  <span className={`flex items-center gap-1 font-mono px-1.5 py-0.5 rounded text-[10px] font-bold border ${isTrial ? 'text-blue-700 bg-blue-50 border-blue-100' : 'text-emerald-700 bg-green-50 border-green-100'}`}>
                                    <Clock className={`h-2.5 w-2.5 ${isTrial ? 'text-blue-500' : 'text-emerald-500'}`} />
                                    {isTrial ? 'Триал до: ' : 'Оплачено до: '} {formatDate(rawDate)}
                                  </span>
                                );
                              })()}

                              <span className="flex items-center gap-1 font-mono text-gray-600 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded text-[10px]">
                                <HardDrive className="h-2.5 w-2.5 text-blue-400" />
                                {cred.total_used_mb > 1024 ? `${(cred.total_used_mb / 1024).toFixed(2)} GB` : `${cred.total_used_mb.toFixed(2)} MB`}
                              </span>
                              <button onClick={() => handleDeleteConfig(cred.id, cred.vpn_username, cred.protocol)} className="text-gray-400 hover:text-red-500 transition p-0.5 hover:bg-red-50 rounded">
                                <XCircle className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <button onClick={() => handleDeleteUser(user.id, user.email)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                        <UserMinus className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export const Route = createRoute({ getParentRoute: () => rootRoute, path: '/admin', component: AdminDashboard });
