'use client';
import React, { useState, useEffect } from 'react';

interface ScreenerResult {
  ticker: string;
  name: string;
  sector: string;
  price: number;
  change_pct: number;
  recommendation: string;
  confidence: number;
  rsi: number;
  trend: string;
}

const SECTORS = ['All', 'Banking', 'Telco', 'Mining', 'Consumer', 'Infrastructure', 'Technology'];
const RECOS = ['All', 'STRONG BUY', 'BUY', 'HOLD', 'SELL'];

const IDX_STOCKS = [
  { ticker: 'BBCA.JK', name: 'Bank Central Asia', sector: 'Banking' },
  { ticker: 'BBRI.JK', name: 'Bank Rakyat Indonesia', sector: 'Banking' },
  { ticker: 'BMRI.JK', name: 'Bank Mandiri', sector: 'Banking' },
  { ticker: 'BBNI.JK', name: 'Bank Negara Indonesia', sector: 'Banking' },
  { ticker: 'TLKM.JK', name: 'Telkom Indonesia', sector: 'Telco' },
  { ticker: 'ASII.JK', name: 'Astra International', sector: 'Consumer' },
  { ticker: 'GOTO.JK', name: 'GoTo Gojek Tokopedia', sector: 'Technology' },
  { ticker: 'ANTM.JK', name: 'Aneka Tambang', sector: 'Mining' },
  { ticker: 'UNVR.JK', name: 'Unilever Indonesia', sector: 'Consumer' },
  { ticker: 'ICBP.JK', name: 'Indofood CBP', sector: 'Consumer' },
  { ticker: 'PTBA.JK', name: 'Bukit Asam', sector: 'Mining' },
  { ticker: 'ADRO.JK', name: 'Adaro Energy', sector: 'Mining' },
  { ticker: 'INDF.JK', name: 'Indofood Sukses', sector: 'Consumer' },
  { ticker: 'PGAS.JK', name: 'Perusahaan Gas Negara', sector: 'Infrastructure' },
  { ticker: 'WIKA.JK', name: 'Wijaya Karya', sector: 'Infrastructure' },
];

export default function StockScreener({ onSelectTicker }: { onSelectTicker: (ticker: string) => void }) {
  const [results, setResults] = useState<ScreenerResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterSector, setFilterSector] = useState('All');
  const [filterReco, setFilterReco] = useState('All');
  const [filterRsiMax, setFilterRsiMax] = useState(100);
  const [filterRsiMin, setFilterRsiMin] = useState(0);
  const [filterConfMin, setFilterConfMin] = useState(0);
  const [sortBy, setSortBy] = useState<'confidence' | 'change_pct' | 'rsi'>('confidence');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    const scan = async () => {
      setLoading(true);
      const allResults: ScreenerResult[] = [];
      
      for (const stock of IDX_STOCKS) {
        try {
          const r = await fetch(`http://localhost:8002/v1/predictions/${stock.ticker}/latest`);
          if (r.ok) {
            const p = await r.json();
            allResults.push({
              ticker: stock.ticker,
              name: stock.name,
              sector: stock.sector,
              price: p.current_price ?? 0,
              change_pct: p.change_pct ?? 0,
              recommendation: p.recommendation ?? 'HOLD',
              confidence: p.confidence_score ?? 50,
              rsi: p.technical_summary?.RSI ? parseFloat(p.technical_summary.RSI) : 50,
              trend: p.change_pct > 0 ? 'BULLISH' : p.change_pct < 0 ? 'BEARISH' : 'NEUTRAL',
            });
          }
        } catch {
          // Generate synthetic data for offline mode
          const hash = stock.ticker.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
          allResults.push({
            ticker: stock.ticker, name: stock.name, sector: stock.sector,
            price: 1000 + (hash * 37) % 15000,
            change_pct: parseFloat(((hash % 200 - 100) / 20).toFixed(2)),
            recommendation: ['STRONG BUY', 'BUY', 'HOLD', 'SELL'][hash % 4],
            confidence: 50 + (hash % 40),
            rsi: 20 + (hash % 60),
            trend: hash % 2 === 0 ? 'BULLISH' : 'BEARISH',
          });
        }
      }
      setResults(allResults);
      setLoading(false);
    };
    scan();
  }, []);

  const filtered = results
    .filter(r => filterSector === 'All' || r.sector === filterSector)
    .filter(r => filterReco === 'All' || r.recommendation === filterReco)
    .filter(r => r.rsi >= filterRsiMin && r.rsi <= filterRsiMax)
    .filter(r => r.confidence >= filterConfMin)
    .sort((a, b) => sortDir === 'desc' ? (b[sortBy] as number) - (a[sortBy] as number) : (a[sortBy] as number) - (b[sortBy] as number));

  return (
    <section className="space-y-6">
      <div className="bg-[#141413] neo-border p-6 neo-shadow-pink">
        <h3 className="text-2xl font-black uppercase mb-6">🔍 STOCK SCREENER AI</h3>

        {/* FILTERS */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <div>
            <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">SEKTOR</label>
            <select value={filterSector} onChange={e => setFilterSector(e.target.value)} className="w-full bg-[#0D0D0C] neo-border p-2 text-xs font-bold text-[#FFE300]">
              {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">REKOMENDASI</label>
            <select value={filterReco} onChange={e => setFilterReco(e.target.value)} className="w-full bg-[#0D0D0C] neo-border p-2 text-xs font-bold text-[#FFE300]">
              {RECOS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">RSI RANGE</label>
            <div className="flex gap-1">
              <input type="number" min={0} max={100} value={filterRsiMin} onChange={e => setFilterRsiMin(Number(e.target.value))} className="w-1/2 bg-[#0D0D0C] neo-border p-2 text-xs font-bold text-[#F3F3ED]" placeholder="Min" />
              <input type="number" min={0} max={100} value={filterRsiMax} onChange={e => setFilterRsiMax(Number(e.target.value))} className="w-1/2 bg-[#0D0D0C] neo-border p-2 text-xs font-bold text-[#F3F3ED]" placeholder="Max" />
            </div>
          </div>
          <div>
            <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">MIN CONFIDENCE</label>
            <input type="number" min={0} max={100} value={filterConfMin} onChange={e => setFilterConfMin(Number(e.target.value))} className="w-full bg-[#0D0D0C] neo-border p-2 text-xs font-bold text-[#F3F3ED]" />
          </div>
          <div>
            <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">SORT BY</label>
            <select value={sortBy} onChange={e => setSortBy(e.target.value as 'confidence' | 'change_pct' | 'rsi')} className="w-full bg-[#0D0D0C] neo-border p-2 text-xs font-bold text-[#FFE300]">
              <option value="confidence">Confidence</option>
              <option value="change_pct">Change %</option>
              <option value="rsi">RSI</option>
            </select>
          </div>
        </div>

        <div className="text-[9px] font-bold uppercase text-[#F3F3ED]/40 mb-3">
          DITEMUKAN {filtered.length} SAHAM DARI {results.length} {/* KLIK UNTUK ANALISIS */}
        </div>

        {/* RESULTS TABLE */}
        {loading ? (
          <div className="h-48 flex items-center justify-center animate-pulse text-[#FFE300] font-bold uppercase text-xs">Scanning {IDX_STOCKS.length} saham IDX...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-3 border-[#F3F3ED] text-[9px] font-black uppercase text-[#F3F3ED]/40">
                  <th className="py-2 text-left">TICKER</th>
                  <th className="py-2 text-left">NAMA</th>
                  <th className="py-2 text-left">SEKTOR</th>
                  <th className="py-2 text-right cursor-pointer hover:text-[#FFE300]" onClick={() => { setSortBy('change_pct'); setSortDir(d => d === 'desc' ? 'asc' : 'desc'); }}>CHANGE %</th>
                  <th className="py-2 text-right cursor-pointer hover:text-[#FFE300]" onClick={() => { setSortBy('rsi'); setSortDir(d => d === 'desc' ? 'asc' : 'desc'); }}>RSI</th>
                  <th className="py-2 text-right cursor-pointer hover:text-[#FFE300]" onClick={() => { setSortBy('confidence'); setSortDir(d => d === 'desc' ? 'asc' : 'desc'); }}>CONFIDENCE</th>
                  <th className="py-2 text-center">REKO</th>
                  <th className="py-2 text-center">TREND</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.ticker} className="border-b border-[#262624] hover:bg-[#1a1a19] cursor-pointer transition-colors" onClick={() => onSelectTicker(r.ticker)}>
                    <td className="py-3 font-black text-[#FFE300]">{r.ticker.replace('.JK','')}</td>
                    <td className="py-3 text-xs text-[#F3F3ED]/60">{r.name}</td>
                    <td className="py-3 text-xs text-[#00E5FF]">{r.sector}</td>
                    <td className={`py-3 text-right font-black ${r.change_pct >= 0 ? 'text-[#39FF14]' : 'text-[#FF007A]'}`}>{r.change_pct >= 0 ? '+' : ''}{r.change_pct}%</td>
                    <td className={`py-3 text-right font-mono ${r.rsi < 30 ? 'text-[#39FF14]' : r.rsi > 70 ? 'text-[#FF007A]' : 'text-[#F3F3ED]/60'}`}>{r.rsi.toFixed(1)}</td>
                    <td className="py-3 text-right font-mono text-[#FFE300]">{r.confidence}%</td>
                    <td className="py-3 text-center">
                      <span className={`neo-border px-2 py-0.5 text-[9px] font-black ${r.recommendation.includes('BUY') ? 'bg-[#39FF14] text-[#0D0D0C]' : r.recommendation === 'SELL' ? 'bg-[#FF007A] text-[#0D0D0C]' : 'bg-[#262624] text-[#F3F3ED]/60'}`}>{r.recommendation}</span>
                    </td>
                    <td className="py-3 text-center">
                      <span className={`text-[9px] font-black ${r.trend === 'BULLISH' ? 'text-[#39FF14]' : r.trend === 'BEARISH' ? 'text-[#FF007A]' : 'text-[#FFE300]'}`}>{r.trend === 'BULLISH' ? '▲' : r.trend === 'BEARISH' ? '▼' : '—'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
