'use client';
import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface StockInfo { ticker: string; name: string; category: string; sector: string; }
interface ComparisonData { date: string; stockA: number; stockB: number; }

export default function StockComparison({ allStocks }: { allStocks: StockInfo[] }) {
  const [stockA, setStockA] = useState('BBCA.JK');
  const [stockB, setStockB] = useState('BBRI.JK');
  const [chartData, setChartData] = useState<ComparisonData[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [statsA, setStatsA] = useState<Record<string, any> | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [statsB, setStatsB] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchComparison = async () => {
      setLoading(true);
      try {
        const [histA, histB, predA, predB] = await Promise.all([
          fetch(`http://localhost:8000/v1/stocks/${stockA}/history?period=3mo`).then(r => r.json()).catch(() => null),
          fetch(`http://localhost:8000/v1/stocks/${stockB}/history?period=3mo`).then(r => r.json()).catch(() => null),
          fetch(`http://localhost:8000/v1/predictions/${stockA}/latest`).then(r => r.json()).catch(() => null),
          fetch(`http://localhost:8000/v1/predictions/${stockB}/latest`).then(r => r.json()).catch(() => null),
        ]);
        
        if (histA?.data && histB?.data) {
          const merged: ComparisonData[] = [];
          const minLen = Math.min(histA.data.length, histB.data.length);
          for (let i = Math.max(0, histA.data.length - minLen); i < histA.data.length; i++) {
            const j = i - (histA.data.length - minLen);
            if (j >= 0 && j < histB.data.length) {
              merged.push({ date: histA.data[i].date, stockA: histA.data[i].close, stockB: histB.data[j].close });
            }
          }
          setChartData(merged);
        }
        setStatsA(predA);
        setStatsB(predB);
      } catch { /* fallback handled */ }
      setLoading(false);
    };
    fetchComparison();
  }, [stockA, stockB]);

  const renderStat = (label: string, valA: string | number, valB: string | number, higherIsBetter = true) => {
    const numA = typeof valA === 'number' ? valA : parseFloat(String(valA)) || 0;
    const numB = typeof valB === 'number' ? valB : parseFloat(String(valB)) || 0;
    const aWins = higherIsBetter ? numA > numB : numA < numB;
    return (
      <div key={label} className="grid grid-cols-3 gap-2 items-center py-3 border-b border-[#262624]">
        <div className={`text-right font-black text-lg ${aWins ? 'text-[#39FF14]' : 'text-[#F3F3ED]/60'}`}>{valA}</div>
        <div className="text-center text-[9px] font-black uppercase text-[#FFE300] tracking-wider">{label}</div>
        <div className={`text-left font-black text-lg ${!aWins ? 'text-[#39FF14]' : 'text-[#F3F3ED]/60'}`}>{valB}</div>
      </div>
    );
  };

  return (
    <section className="space-y-6">
      <div className="bg-[#141413] neo-border p-6 neo-shadow-cyan">
        <h3 className="text-2xl font-black uppercase mb-6">⚔️ STOCK VS BATTLE</h3>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <select value={stockA} onChange={e => setStockA(e.target.value)} className="bg-[#0D0D0C] neo-border p-3 font-black uppercase text-[#39FF14]">
            {allStocks.map(s => <option key={s.ticker} value={s.ticker}>{s.ticker.replace('.JK','')}</option>)}
          </select>
          <select value={stockB} onChange={e => setStockB(e.target.value)} className="bg-[#0D0D0C] neo-border p-3 font-black uppercase text-[#FF007A]">
            {allStocks.map(s => <option key={s.ticker} value={s.ticker}>{s.ticker.replace('.JK','')}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center animate-pulse text-[#FFE300] font-bold uppercase text-xs">Memuat data perbandingan...</div>
        ) : (
          <>
            <div className="h-[300px] bg-[#0D0D0C] neo-border p-4 mb-6">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#262624" vertical={false} />
                  <XAxis dataKey="date" stroke="#F3F3ED" fontSize={9} tickLine={false} />
                  <YAxis yAxisId="left" stroke="#39FF14" fontSize={9} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" stroke="#FF007A" fontSize={9} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0D0D0C', border: '3px solid #F3F3ED', fontFamily: 'var(--font-space-grotesk)' }} />
                  <Area yAxisId="left" type="monotone" dataKey="stockA" stroke="#39FF14" strokeWidth={3} fill="none" name={stockA.replace('.JK','')} />
                  <Area yAxisId="right" type="monotone" dataKey="stockB" stroke="#FF007A" strokeWidth={3} fill="none" name={stockB.replace('.JK','')} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {statsA && statsB && (
              <div className="bg-[#0D0D0C] neo-border p-6">
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="text-center font-black text-2xl text-[#39FF14]">{stockA.replace('.JK','')}</div>
                  <div className="text-center font-black text-sm text-[#FFE300] uppercase">VS</div>
                  <div className="text-center font-black text-2xl text-[#FF007A]">{stockB.replace('.JK','')}</div>
                </div>
                {renderStat('HARGA', `Rp${statsA.current_price?.toLocaleString()}`, `Rp${statsB.current_price?.toLocaleString()}`)}
                {renderStat('PREDIKSI H+1', `Rp${statsA.predicted_close?.toLocaleString()}`, `Rp${statsB.predicted_close?.toLocaleString()}`)}
                {renderStat('CONFIDENCE', `${statsA.confidence_score}%`, `${statsB.confidence_score}%`)}
                {renderStat('CHANGE %', `${statsA.change_pct}%`, `${statsB.change_pct}%`)}
                {renderStat('FUNDAMENTAL', statsA.fundamental_score, statsB.fundamental_score)}
                {renderStat('REKOMENDASI', statsA.recommendation, statsB.recommendation)}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
