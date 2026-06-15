'use client';
import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DetailPrediction {
  current_price: number;
  predicted_close: number;
  change_pct: number;
  confidence_score: number;
  recommendation: string;
  news_sentiment: string;
  fundamental_score: number;
  technical_summary?: Record<string, string>;
}

interface HistoryItem { date: string; close: number; }

interface NewsArticle {
  uuid: string;
  title: string;
  publisher: string;
  publish_time: string;
  sentiment: string;
  score: number;
}

const TIMEFRAMES = ['1mo', '3mo', '6mo', '1y'];

const COMPANY_INFO: Record<string, { name: string; sector: string; desc: string }> = {
  'BBCA.JK': { name: 'PT Bank Central Asia Tbk', sector: 'Perbankan', desc: 'Bank swasta terbesar di Indonesia berdasarkan kapitalisasi pasar. Fokus pada perbankan ritel dan korporasi.' },
  'BBRI.JK': { name: 'PT Bank Rakyat Indonesia Tbk', sector: 'Perbankan', desc: 'Bank terbesar di Indonesia dengan fokus pada segmen mikro, kecil, dan menengah (UMKM).' },
  'BMRI.JK': { name: 'PT Bank Mandiri Tbk', sector: 'Perbankan', desc: 'Bank BUMN terbesar di Indonesia berdasarkan total aset.' },
  'BBNI.JK': { name: 'PT Bank Negara Indonesia Tbk', sector: 'Perbankan', desc: 'Salah satu dari empat bank BUMN terbesar di Indonesia.' },
  'TLKM.JK': { name: 'PT Telkom Indonesia Tbk', sector: 'Telekomunikasi', desc: 'Perusahaan telekomunikasi terbesar di Indonesia dan salah satu BUMN paling menguntungkan.' },
  'ASII.JK': { name: 'PT Astra International Tbk', sector: 'Konglomerasi', desc: 'Konglomerasi terbesar di Indonesia dengan bisnis di otomotif, agribisnis, infrastruktur, dan IT.' },
  'GOTO.JK': { name: 'PT GoTo Gojek Tokopedia Tbk', sector: 'Teknologi', desc: 'Ekosistem digital terbesar di Indonesia (Gojek + Tokopedia). Ride-hailing, e-commerce, fintech.' },
  'ANTM.JK': { name: 'PT Aneka Tambang Tbk', sector: 'Pertambangan', desc: 'Perusahaan pertambangan BUMN yang memproduksi nikel, emas, dan mineral lainnya.' },
  'UNVR.JK': { name: 'PT Unilever Indonesia Tbk', sector: 'Konsumer', desc: 'Produsen consumer goods terbesar di Indonesia (Lifebuoy, Rinso, Wall\'s, dsb).' },
  'ICBP.JK': { name: 'PT Indofood CBP Sukses Makmur', sector: 'Konsumer', desc: 'Produsen consumer branded products terbesar di Indonesia (Indomie, Chitato, dsb).' },
};

export default function StockDetail({ ticker, onBack }: { ticker: string; onBack: () => void }) {
  const [pred, setPred] = useState<DetailPrediction | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [timeframe, setTimeframe] = useState('3mo');
  const [loading, setLoading] = useState(true);

  const info = COMPANY_INFO[ticker] ?? { name: ticker, sector: 'Unknown', desc: 'Data emiten tidak tersedia.' };

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [predRes, histRes, newsRes] = await Promise.all([
          fetch(`http://localhost:8000/v1/predictions/${ticker}/latest`).then(r => r.json()).catch(() => null),
          fetch(`http://localhost:8000/v1/stocks/${ticker}/history?period=${timeframe}`).then(r => r.json()).catch(() => null),
          fetch(`http://localhost:8000/v1/stocks/${ticker}/news`).then(r => r.json()).catch(() => []),
        ]);
        if (predRes) setPred(predRes);
        if (histRes?.data) setHistory(histRes.data);
        if (Array.isArray(newsRes)) setNews(newsRes);
      } catch { /* fallback */ }
      setLoading(false);
    };
    fetchAll();
  }, [ticker, timeframe]);

  return (
    <section className="space-y-6">
      {/* HEADER */}
      <div className="bg-[#141413] neo-border p-6 neo-shadow-cyan">
        <div className="flex items-center gap-4 mb-4">
          <button onClick={onBack} className="neo-border px-3 py-2 bg-[#262624] font-black text-xs uppercase hover:bg-[#FFE300] hover:text-[#0D0D0C] transition-colors">← KEMBALI</button>
          <div>
            <h2 className="text-3xl font-black text-[#FFE300]">{ticker.replace('.JK','')}</h2>
            <p className="text-sm text-[#F3F3ED]/60 font-bold">{info.name}</p>
          </div>
          <span className="neo-border px-3 py-1 bg-[#00E5FF] text-[#0D0D0C] text-[10px] font-black uppercase">{info.sector}</span>
        </div>
        <p className="text-xs text-[#F3F3ED]/40 leading-relaxed">{info.desc}</p>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center animate-pulse text-[#FFE300] font-bold uppercase text-xs">Memuat data {ticker}...</div>
      ) : (
        <>
          {/* PRICE & PREDICTION */}
          {pred && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#141413] neo-border p-4">
                <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">HARGA SAAT INI</span>
                <div className="font-black text-2xl text-[#F3F3ED]">Rp{pred.current_price?.toLocaleString('id-ID')}</div>
              </div>
              <div className="bg-[#141413] neo-border p-4">
                <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">PREDIKSI H+1</span>
                <div className={`font-black text-2xl ${(pred.change_pct ?? 0) >= 0 ? 'text-[#39FF14]' : 'text-[#FF007A]'}`}>Rp{pred.predicted_close?.toLocaleString('id-ID')}</div>
              </div>
              <div className="bg-[#141413] neo-border p-4">
                <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">CHANGE</span>
                <div className={`font-black text-2xl ${(pred.change_pct ?? 0) >= 0 ? 'text-[#39FF14]' : 'text-[#FF007A]'}`}>{(pred.change_pct ?? 0) >= 0 ? '+' : ''}{pred.change_pct}%</div>
              </div>
              <div className="bg-[#141413] neo-border p-4">
                <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">AI VERDICT</span>
                <div className={`neo-border px-3 py-1 text-center text-sm font-black ${pred.recommendation?.includes('BUY') ? 'bg-[#39FF14] text-[#0D0D0C]' : pred.recommendation === 'SELL' ? 'bg-[#FF007A] text-[#0D0D0C]' : 'bg-[#FFE300] text-[#0D0D0C]'}`}>
                  {pred.recommendation}
                </div>
              </div>
            </div>
          )}

          {/* CHART WITH TIMEFRAME SELECTOR */}
          <div className="bg-[#141413] neo-border p-6">
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-black uppercase text-sm">GRAFIK HARGA</h4>
              <div className="flex gap-1">
                {TIMEFRAMES.map(tf => (
                  <button key={tf} onClick={() => setTimeframe(tf)} className={`neo-border px-3 py-1 text-[10px] font-black uppercase transition-colors ${timeframe === tf ? 'bg-[#FFE300] text-[#0D0D0C]' : 'bg-[#0D0D0C] text-[#F3F3ED]/40 hover:text-[#FFE300]'}`}>{tf}</button>
                ))}
              </div>
            </div>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history}>
                  <defs>
                    <linearGradient id="detailGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FFE300" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#FFE300" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#262624" vertical={false} />
                  <XAxis dataKey="date" stroke="#F3F3ED" fontSize={9} tickLine={false} />
                  <YAxis stroke="#FFE300" fontSize={9} tickLine={false} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ backgroundColor: '#0D0D0C', border: '3px solid #F3F3ED' }} />
                  <Area type="monotone" dataKey="close" stroke="#FFE300" strokeWidth={3} fill="url(#detailGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* TECHNICAL INDICATORS */}
          {pred?.technical_summary && (
            <div className="bg-[#141413] neo-border p-6">
              <h4 className="font-black uppercase text-sm mb-4">📊 INDIKATOR TEKNIKAL</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(pred.technical_summary).map(([key, val]) => (
                  <div key={key} className="bg-[#0D0D0C] neo-border p-3">
                    <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">{key}</span>
                    <div className="font-black text-sm text-[#00E5FF]">{val}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="bg-[#0D0D0C] neo-border p-3">
                  <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">FUNDAMENTAL SCORE</span>
                  <div className="font-black text-lg text-[#FFE300]">{pred.fundamental_score}/100</div>
                </div>
                <div className="bg-[#0D0D0C] neo-border p-3">
                  <span className="text-[9px] font-black uppercase text-[#F3F3ED]/40 block mb-1">CONFIDENCE</span>
                  <div className="font-black text-lg text-[#39FF14]">{pred.confidence_score}%</div>
                </div>
              </div>
            </div>
          )}

          {/* NEWS FEED */}
          {news.length > 0 && (
            <div className="bg-[#141413] neo-border p-6">
              <h4 className="font-black uppercase text-sm mb-4">📰 BERITA TERKAIT</h4>
              <div className="space-y-3">
                {news.map(article => {
                  const sentColor = article.sentiment === 'BULLISH' ? '#39FF14' : article.sentiment === 'BEARISH' ? '#FF007A' : '#FFE300';
                  return (
                    <div key={article.uuid} className="bg-[#0D0D0C] neo-border p-3 border-l-4 hover:-translate-y-0.5 transition-transform" style={{ borderLeftColor: sentColor }}>
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex-1">
                          <h5 className="font-bold text-xs leading-snug mb-1">{article.title}</h5>
                          <span className="text-[9px] text-[#F3F3ED]/30 font-bold">{article.publisher} • {article.publish_time}</span>
                        </div>
                        <span className="neo-border px-2 py-0.5 text-[8px] font-black flex-shrink-0" style={{ backgroundColor: sentColor, color: '#0D0D0C' }}>
                          {article.sentiment}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
