'use client';
import React, { useState, useEffect, useCallback } from 'react';

interface PortfolioHolding {
  ticker: string;
  name: string;
  qty: number;
  avgPrice: number;
  currentPrice: number;
}

interface Transaction {
  id: string;
  ticker: string;
  type: 'BUY' | 'SELL';
  qty: number;
  price: number;
  timestamp: string;
}

const INITIAL_BALANCE = 100_000_000;

export default function PaperTrading() {
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [holdings, setHoldings] = useState<PortfolioHolding[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [ticker, setTicker] = useState('BBCA.JK');
  const [qty, setQty] = useState(100);
  const [currentPrice, setCurrentPrice] = useState(0);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('futra_portfolio');
    if (saved) {
      const data = JSON.parse(saved);
      setBalance(data.balance ?? INITIAL_BALANCE);
      setHoldings(data.holdings ?? []);
      setTransactions(data.transactions ?? []);
    }
  }, []);

  // Save to localStorage
  const saveState = useCallback((b: number, h: PortfolioHolding[], t: Transaction[]) => {
    localStorage.setItem('futra_portfolio', JSON.stringify({ balance: b, holdings: h, transactions: t }));
  }, []);

  // Fetch current price when ticker changes
  useEffect(() => {
    fetch(`http://localhost:8000/v1/predictions/${ticker}/latest`)
      .then(r => r.json())
      .then(d => setCurrentPrice(d.current_price ?? 0))
      .catch(() => {
        const hash = ticker.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
        setCurrentPrice(1000 + (hash * 37) % 12000);
      });
  }, [ticker]);

  const executeTrade = (type: 'BUY' | 'SELL') => {
    if (qty <= 0 || currentPrice <= 0) return;
    const grossAmount = qty * 100 * currentPrice;
    
    if (type === 'BUY') {
      const fee = Math.round(grossAmount * 0.0015);
      const totalCost = grossAmount + fee;
      if (totalCost > balance) return alert('Saldo tidak cukup (termasuk biaya transaksi 0.15%)!');
      const newBalance = balance - totalCost;
      const existing = holdings.find(h => h.ticker === ticker);
      let newHoldings: PortfolioHolding[];
      if (existing) {
        const newAvg = ((existing.avgPrice * existing.qty) + (qty * currentPrice)) / (existing.qty + qty);
        newHoldings = holdings.map(h => h.ticker === ticker ? { ...h, qty: h.qty + qty, avgPrice: newAvg, currentPrice } : h);
      } else {
        newHoldings = [...holdings, { ticker, name: ticker.replace('.JK',''), qty, avgPrice: currentPrice, currentPrice }];
      }
      const tx: Transaction = { id: Date.now().toString(), ticker, type: 'BUY', qty, price: currentPrice, timestamp: new Date().toLocaleString('id-ID') };
      setBalance(newBalance);
      setHoldings(newHoldings);
      setTransactions(prev => { const nt = [tx, ...prev].slice(0, 50); saveState(newBalance, newHoldings, nt); return nt; });
    } else {
      const existing = holdings.find(h => h.ticker === ticker);
      if (!existing || existing.qty < qty) return alert('Lot tidak mencukupi!');
      const fee = Math.round(grossAmount * 0.0025);
      const netProceeds = grossAmount - fee;
      const newBalance = balance + netProceeds;
      let newHoldings: PortfolioHolding[];
      if (existing.qty === qty) {
        newHoldings = holdings.filter(h => h.ticker !== ticker);
      } else {
        newHoldings = holdings.map(h => h.ticker === ticker ? { ...h, qty: h.qty - qty, currentPrice } : h);
      }
      const tx: Transaction = { id: Date.now().toString(), ticker, type: 'SELL', qty, price: currentPrice, timestamp: new Date().toLocaleString('id-ID') };
      setBalance(newBalance);
      setHoldings(newHoldings);
      setTransactions(prev => { const nt = [tx, ...prev].slice(0, 50); saveState(newBalance, newHoldings, nt); return nt; });
    }
  };

  const portfolioValue = holdings.reduce((acc, h) => acc + (h.currentPrice * h.qty * 100), 0);
  const totalAsset = balance + portfolioValue;
  const totalPnl = totalAsset - INITIAL_BALANCE;
  const pnlPct = ((totalPnl / INITIAL_BALANCE) * 100).toFixed(2);

  const resetPortfolio = () => {
    setBalance(INITIAL_BALANCE);
    setHoldings([]);
    setTransactions([]);
    localStorage.removeItem('futra_portfolio');
  };

  return (
    <section className="space-y-6">
      {/* PORTFOLIO OVERVIEW */}
      <div className="bg-[#141413] neo-border p-6 neo-shadow-yellow">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-black uppercase">💰 PAPER TRADING</h3>
          <button onClick={resetPortfolio} className="neo-border px-3 py-1 bg-[#FF007A] text-[#0D0D0C] font-black text-xs uppercase hover:scale-105 transition-transform">RESET</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-[#0D0D0C] neo-border p-4">
            <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">TOTAL ASET</span>
            <div className="font-black text-xl text-[#FFE300]">Rp{totalAsset.toLocaleString('id-ID')}</div>
          </div>
          <div className="bg-[#0D0D0C] neo-border p-4">
            <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">SALDO CASH</span>
            <div className="font-black text-xl text-[#F3F3ED]">Rp{balance.toLocaleString('id-ID')}</div>
          </div>
          <div className="bg-[#0D0D0C] neo-border p-4">
            <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">NILAI PORTOFOLIO</span>
            <div className="font-black text-xl text-[#00E5FF]">Rp{portfolioValue.toLocaleString('id-ID')}</div>
          </div>
          <div className="bg-[#0D0D0C] neo-border p-4">
            <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">TOTAL P&L</span>
            <div className={`font-black text-xl ${totalPnl >= 0 ? 'text-[#39FF14]' : 'text-[#FF007A]'}`}>
              {totalPnl >= 0 ? '+' : ''}Rp{totalPnl.toLocaleString('id-ID')} ({pnlPct}%)
            </div>
          </div>
        </div>

        {/* TRADE PANEL */}
        <div className="bg-[#0D0D0C] neo-border p-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-2">
              <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">TICKER</label>
              <input value={ticker} onChange={e => setTicker(e.target.value.toUpperCase())} className="w-full bg-[#141413] neo-border p-3 font-black uppercase text-[#FFE300]" />
            </div>
            <div className="lg:col-span-5">
              <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">LOT (100 lembar)</label>
              <div className="flex items-center gap-1">
                <button 
                  type="button"
                  onClick={() => setQty(prev => Math.max(1, prev - 1))}
                  className="neo-border px-3 py-3 bg-[#FF007A] text-[#0D0D0C] font-black hover:scale-105 active:scale-95 transition-transform"
                >
                  -
                </button>
                <input 
                  type="number" 
                  value={qty} 
                  onChange={e => setQty(Math.max(1, Number(e.target.value)))} 
                  min={1} 
                  className="w-20 text-center bg-[#141413] neo-border p-3 font-black text-[#F3F3ED]" 
                />
                <button 
                  type="button"
                  onClick={() => setQty(prev => prev + 1)}
                  className="neo-border px-3 py-3 bg-[#39FF14] text-[#0D0D0C] font-black hover:scale-105 active:scale-95 transition-transform"
                >
                  +
                </button>
                
                {/* QUICK PRESETS */}
                <div className="flex flex-wrap gap-1 ml-2">
                  {[10, 50, 100].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setQty(prev => prev + val)}
                      className="neo-border px-2 py-1.5 bg-[#141413] text-[#FFE300] font-black text-[10px] hover:bg-[#FFE300] hover:text-[#0D0D0C] transition-colors"
                    >
                      +{val}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      if (currentPrice > 0) {
                        const maxLots = Math.floor(balance / (currentPrice * 100));
                        if (maxLots > 0) setQty(maxLots);
                      }
                    }}
                    className="neo-border px-2 py-1.5 bg-[#00E5FF] text-[#0D0D0C] font-black text-[10px] hover:scale-105 transition-transform"
                  >
                    MAX
                  </button>
                </div>
              </div>
            </div>
            <div className="lg:col-span-2">
              <label className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">HARGA SAAT INI</label>
              <div className="neo-border p-3 bg-[#141413] font-black text-[#00E5FF]">Rp{currentPrice.toLocaleString('id-ID')}</div>
            </div>
            <div className="lg:col-span-3 flex gap-2">
              <button onClick={() => executeTrade('BUY')} className="flex-1 neo-border p-3 bg-[#39FF14] text-[#0D0D0C] font-black uppercase hover:scale-105 transition-transform">BUY</button>
              <button onClick={() => executeTrade('SELL')} className="flex-1 neo-border p-3 bg-[#FF007A] text-[#0D0D0C] font-black uppercase hover:scale-105 transition-transform">SELL</button>
            </div>
          </div>
          
          {/* LIVE FORMULA BREAKDOWN */}
          <div className="mt-4 p-3 bg-[#141413] neo-border flex flex-col gap-2">
            <div className="flex justify-between items-center text-[10px] font-black text-[#F3F3ED]/40 uppercase tracking-wider">
              <span>KALKULASI ORDER</span>
              <span>BIAYA TRANSAKSI: BUY 0.15% / SELL 0.25%</span>
            </div>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 font-mono text-xs text-[#F3F3ED]/60">
              <div>
                Gross: {qty} Lot × 100 × Rp{currentPrice.toLocaleString('id-ID')} = <span className="font-bold text-[#F3F3ED]">Rp{(qty * 100 * currentPrice).toLocaleString('id-ID')}</span>
              </div>
              <div className="flex flex-wrap gap-4">
                <span>Fee (BUY): Rp{Math.round(qty * 100 * currentPrice * 0.0015).toLocaleString('id-ID')}</span>
                <span>Fee (SELL): Rp{Math.round(qty * 100 * currentPrice * 0.0025).toLocaleString('id-ID')}</span>
                <span>| Net BUY: <span className="text-[#39FF14] font-black">Rp{Math.round(qty * 100 * currentPrice * 1.0015).toLocaleString('id-ID')}</span></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* HOLDINGS */}
      {holdings.length > 0 && (
        <div className="bg-[#141413] neo-border p-6 neo-shadow-green">
          <h3 className="text-lg font-black uppercase mb-4">📊 PORTOFOLIO HOLDINGS</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-3 border-[#F3F3ED] text-[9px] font-black uppercase text-[#F3F3ED]/40">
                  <th className="py-2 text-left">SAHAM</th>
                  <th className="py-2 text-right">LOT</th>
                  <th className="py-2 text-right">AVG PRICE</th>
                  <th className="py-2 text-right">HARGA SAAT INI</th>
                  <th className="py-2 text-right">NILAI</th>
                  <th className="py-2 text-right">P&L</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map(h => {
                  const val = h.currentPrice * h.qty * 100;
                  const pnl = (h.currentPrice - h.avgPrice) * h.qty * 100;
                  const pnlPercent = (((h.currentPrice - h.avgPrice) / h.avgPrice) * 100).toFixed(2);
                  return (
                    <tr key={h.ticker} className="border-b border-[#262624] hover:bg-[#1a1a19]">
                      <td className="py-3 font-black text-[#FFE300]">{h.ticker.replace('.JK','')}</td>
                      <td className="py-3 text-right font-mono">{h.qty}</td>
                      <td className="py-3 text-right font-mono">Rp{h.avgPrice.toLocaleString('id-ID')}</td>
                      <td className="py-3 text-right font-mono text-[#00E5FF]">Rp{h.currentPrice.toLocaleString('id-ID')}</td>
                      <td className="py-3 text-right font-mono">Rp{val.toLocaleString('id-ID')}</td>
                      <td className={`py-3 text-right font-black ${pnl >= 0 ? 'text-[#39FF14]' : 'text-[#FF007A]'}`}>
                        {pnl >= 0 ? '+' : ''}{pnlPercent}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TRANSACTION HISTORY */}
      {transactions.length > 0 && (
        <div className="bg-[#141413] neo-border p-6">
          <h3 className="text-lg font-black uppercase mb-4">📜 RIWAYAT TRANSAKSI</h3>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {transactions.map(tx => (
              <div key={tx.id} className="flex items-center justify-between p-3 neo-border bg-[#0D0D0C]">
                <div className="flex items-center gap-3">
                  <span className={`neo-border px-2 py-1 text-[10px] font-black ${tx.type === 'BUY' ? 'bg-[#39FF14] text-[#0D0D0C]' : 'bg-[#FF007A] text-[#0D0D0C]'}`}>{tx.type}</span>
                  <span className="font-black text-[#FFE300]">{tx.ticker.replace('.JK','')}</span>
                  <span className="text-xs text-[#F3F3ED]/40">{tx.qty} lot @ Rp{tx.price.toLocaleString('id-ID')}</span>
                </div>
                <div className="text-[9px] font-mono text-[#F3F3ED]/30">{tx.timestamp}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
