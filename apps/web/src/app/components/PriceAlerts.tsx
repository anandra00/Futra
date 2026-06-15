'use client';
import React, { useState, useEffect, useCallback } from 'react';

interface PriceAlert {
  id: string;
  ticker: string;
  targetPrice: number;
  direction: 'ABOVE' | 'BELOW';
  currentPrice: number;
  triggered: boolean;
  createdAt: string;
  triggeredAt?: string;
}

export default function PriceAlerts() {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [newTicker, setNewTicker] = useState('BBCA.JK');
  const [newTarget, setNewTarget] = useState(0);
  const [newDirection, setNewDirection] = useState<'ABOVE' | 'BELOW'>('ABOVE');

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('futra_alerts');
    if (saved) setAlerts(JSON.parse(saved));
  }, []);

  const saveAlerts = useCallback((a: PriceAlert[]) => {
    localStorage.setItem('futra_alerts', JSON.stringify(a));
    setAlerts(a);
  }, []);

  const addAlert = () => {
    if (!newTicker || newTarget <= 0) return;
    const alert: PriceAlert = {
      id: Date.now().toString(),
      ticker: newTicker.toUpperCase(),
      targetPrice: newTarget,
      direction: newDirection,
      currentPrice: 0,
      triggered: false,
      createdAt: new Date().toLocaleString('id-ID'),
    };
    saveAlerts([alert, ...alerts]);
  };

  const removeAlert = (id: string) => {
    saveAlerts(alerts.filter(a => a.id !== id));
  };

  // Check alerts periodically
  useEffect(() => {
    const checkAlerts = async () => {
      const updated = [...alerts];
      let hasChanges = false;

      for (const alert of updated) {
        if (alert.triggered) continue;
        try {
          const r = await fetch(`http://localhost:8000/v1/predictions/${alert.ticker}/latest`);
          if (r.ok) {
            const data = await r.json();
            alert.currentPrice = data.current_price ?? 0;
            
            const isTriggered = alert.direction === 'ABOVE' 
              ? alert.currentPrice >= alert.targetPrice 
              : alert.currentPrice <= alert.targetPrice;
            
            if (isTriggered) {
              alert.triggered = true;
              alert.triggeredAt = new Date().toLocaleString('id-ID');
              hasChanges = true;
              
              // Browser notification
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(`🚨 FUTRA ALERT: ${alert.ticker}`, {
                  body: `Harga ${alert.direction === 'ABOVE' ? 'naik di atas' : 'turun di bawah'} Rp${alert.targetPrice.toLocaleString('id-ID')}!\nHarga saat ini: Rp${alert.currentPrice.toLocaleString('id-ID')}`,
                  icon: '/favicon.ico',
                });
              }
            }
          }
        } catch {
          // Skip on error
        }
      }
      if (hasChanges) saveAlerts(updated);
    };

    checkAlerts();
    const interval = setInterval(checkAlerts, 30000);
    return () => clearInterval(interval);
  }, [alerts, saveAlerts]);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const activeAlerts = alerts.filter(a => !a.triggered);
  const triggeredAlerts = alerts.filter(a => a.triggered);

  return (
    <section className="space-y-6">
      <div className="bg-[#141413] neo-border p-6 neo-shadow-yellow">
        <h3 className="text-2xl font-black uppercase mb-2">🔔 PRICE ALERTS</h3>
        <p className="text-[9px] font-bold uppercase text-[#F3F3ED]/40 tracking-wider mb-6">
          SET TARGET HARGA — NOTIFIKASI BROWSER OTOMATIS SAAT TERCAPAI // CEK SETIAP 30 DETIK
        </p>

        {/* ADD ALERT FORM */}
        <div className="bg-[#0D0D0C] neo-border p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">TICKER</label>
              <input value={newTicker} onChange={e => setNewTicker(e.target.value.toUpperCase())} className="w-full bg-[#141413] neo-border p-3 font-black uppercase text-[#FFE300]" placeholder="BBCA.JK" />
            </div>
            <div>
              <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">TARGET HARGA (Rp)</label>
              <input type="number" value={newTarget || ''} onChange={e => setNewTarget(Number(e.target.value))} className="w-full bg-[#141413] neo-border p-3 font-black text-[#F3F3ED]" placeholder="10500" />
            </div>
            <div>
              <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">KONDISI</label>
              <select value={newDirection} onChange={e => setNewDirection(e.target.value as 'ABOVE' | 'BELOW')} className="w-full bg-[#141413] neo-border p-3 font-black text-[#00E5FF]">
                <option value="ABOVE">NAIK DI ATAS ▲</option>
                <option value="BELOW">TURUN DI BAWAH ▼</option>
              </select>
            </div>
            <button onClick={addAlert} className="neo-border p-3 bg-[#FFE300] text-[#0D0D0C] font-black uppercase hover:scale-105 transition-transform">
              + SET ALERT
            </button>
          </div>
        </div>

        {/* ACTIVE ALERTS */}
        {activeAlerts.length > 0 && (
          <div className="mb-6">
            <h4 className="text-sm font-black uppercase text-[#39FF14] mb-3">⚡ AKTIF ({activeAlerts.length})</h4>
            <div className="space-y-2">
              {activeAlerts.map(a => (
                <div key={a.id} className="flex items-center justify-between p-4 neo-border bg-[#0D0D0C] border-l-4 border-l-[#FFE300]">
                  <div className="flex items-center gap-4">
                    <span className="font-black text-[#FFE300] text-lg">{a.ticker.replace('.JK','')}</span>
                    <span className={`neo-border px-2 py-0.5 text-[9px] font-black ${a.direction === 'ABOVE' ? 'bg-[#39FF14] text-[#0D0D0C]' : 'bg-[#FF007A] text-[#0D0D0C]'}`}>
                      {a.direction === 'ABOVE' ? '▲ NAIK DI ATAS' : '▼ TURUN DI BAWAH'}
                    </span>
                    <span className="font-black text-lg text-[#F3F3ED]">Rp{a.targetPrice.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] text-[#F3F3ED]/30 font-mono">{a.createdAt}</span>
                    <button onClick={() => removeAlert(a.id)} className="neo-border px-2 py-1 bg-[#FF007A] text-[#0D0D0C] text-[9px] font-black hover:scale-110 transition-transform">✕</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TRIGGERED ALERTS */}
        {triggeredAlerts.length > 0 && (
          <div>
            <h4 className="text-sm font-black uppercase text-[#FF007A] mb-3">🔥 TRIGGERED ({triggeredAlerts.length})</h4>
            <div className="space-y-2">
              {triggeredAlerts.map(a => (
                <div key={a.id} className="flex items-center justify-between p-4 neo-border bg-[#241316]/50 border-l-4 border-l-[#FF007A] opacity-60">
                  <div className="flex items-center gap-4">
                    <span className="font-black text-[#FFE300]">{a.ticker.replace('.JK','')}</span>
                    <span className="text-xs text-[#F3F3ED]/40">TARGET Rp{a.targetPrice.toLocaleString('id-ID')}</span>
                    <span className="text-xs font-bold text-[#39FF14]">HIT @ Rp{a.currentPrice.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] text-[#F3F3ED]/30 font-mono">{a.triggeredAt}</span>
                    <button onClick={() => removeAlert(a.id)} className="text-[#FF007A] hover:scale-110">✕</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {alerts.length === 0 && (
          <div className="p-8 text-center neo-border border-dashed border-[#262624]">
            <p className="text-xs font-bold uppercase text-[#F3F3ED]/40">BELUM ADA ALERT — SET TARGET HARGA DI ATAS UNTUK MULAI</p>
          </div>
        )}
      </div>
    </section>
  );
}
