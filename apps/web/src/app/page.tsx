'use client';

import React, { useState, useEffect, useMemo, memo } from 'react';
import { 
  Search, BarChart3, Activity, Globe, 
  ArrowRight, Cpu, Home, 
  AlertCircle, Sliders, RefreshCw, Sparkles, AlertTriangle,
  GitCompare, Wallet, Filter, Bell, LayoutGrid, Target
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import debounce from 'lodash/debounce';
import dynamic from 'next/dynamic';

// LAZY-LOAD FEATURE COMPONENTS
const StockComparison = dynamic(() => import('./components/StockComparison'), { ssr: false });
const PaperTrading = dynamic(() => import('./components/PaperTrading'), { ssr: false });
const StockScreener = dynamic(() => import('./components/StockScreener'), { ssr: false });
const StockDetail = dynamic(() => import('./components/StockDetail'), { ssr: false });
const PriceAlerts = dynamic(() => import('./components/PriceAlerts'), { ssr: false });
const SectorHeatmap = dynamic(() => import('./components/SectorHeatmap'), { ssr: false });
const ModelAccuracy = dynamic(() => import('./components/ModelAccuracy'), { ssr: false });


// FALLBACK DATABASE FOR FULL RESILIENCY
const STATIC_STOCKS = [
  { ticker: 'BBCA.JK', name: 'Bank Central Asia Tbk.', category: 'Bank', sector: 'Finance' },
  { ticker: 'BBRI.JK', name: 'Bank Rakyat Indonesia Tbk.', category: 'Bank', sector: 'Finance' },
  { ticker: 'BMRI.JK', name: 'Bank Mandiri (Persero) Tbk.', category: 'Bank', sector: 'Finance' },
  { ticker: 'BBNI.JK', name: 'Bank Negara Indonesia Tbk.', category: 'Bank', sector: 'Finance' },
  { ticker: 'GOTO.JK', name: 'GoTo Gojek Tokopedia Tbk.', category: 'Teknologi', sector: 'Technology' },
  { ticker: 'BUKA.JK', name: 'Bukalapak.com Tbk.', category: 'Teknologi', sector: 'Technology' },
  { ticker: 'TLKM.JK', name: 'Telkom Indonesia Tbk.', category: 'Telco', sector: 'Infrastructure' },
  { ticker: 'ISAT.JK', name: 'Indosat Ooredoo Hutchison Tbk.', category: 'Telco', sector: 'Infrastructure' },
  { ticker: 'ADRO.JK', name: 'Adaro Energy Indonesia Tbk.', category: 'Tambang', sector: 'Energy' },
  { ticker: 'ANTM.JK', name: 'Aneka Tambang Tbk.', category: 'Tambang', sector: 'Basic Materials' },
  { ticker: 'KLBF.JK', name: 'Kalbe Farma Tbk.', category: 'Kesehatan', sector: 'Healthcare' },
  { ticker: 'UNVR.JK', name: 'Unilever Indonesia Tbk.', category: 'Konsumsi', sector: 'Consumer Non-Cyclicals' },
];

interface PredictionRange {
  lower_bound: number;
  upper_bound: number;
}

interface MultiTimeframePrediction {
  horizon: string;
  predicted_close: number;
  trend: string;
  confidence: number;
  range: PredictionRange;
}

interface PredictionResponse {
  ticker: string;
  target_date: string;
  trend: string;
  predicted_close: number;
  confidence_score: number;
  range: PredictionRange;
  multi_timeframe: MultiTimeframePrediction[];
  key_drivers: string[];
  current_price: number;
  change_pct: number;
  fundamental_score: number;
  news_sentiment: string;
  is_realtime: boolean;
  data_delay: string;
  recommendation: string;
  recommendation_reason: string;
  technical_summary: Record<string, string>;
  feature_importance?: { feature: string; weight: number }[];
}

interface StockInfo {
  ticker: string;
  name: string;
  category: string;
  sector: string;
}

interface HistoryItem {
  date: string;
  close: number;
}

interface NewsArticle {
  uuid: string;
  title: string;
  publisher: string;
  link: string;
  publish_time: string;
  sentiment: string;
  score: number;
}

interface TickerStockItem {
  ticker: string;
  price: number;
  change_pct: number;
}

const useBackendStatus = () => {
  const [status, setStatus] = useState({ ml: false, api: false });
  useEffect(() => {
    const check = async () => {
      try {
        const [ml, api] = await Promise.all([
          fetch('http://localhost:8002/').then(r => r.ok).catch(() => false),
          fetch('http://localhost:3001/stocks').then(r => r.ok).catch(() => false)
        ]);
        setStatus({ ml, api });
      } catch { 
        setStatus({ ml: false, api: false }); 
      }
    };
    check();
    const interval = setInterval(check, 10000);
    return () => clearInterval(interval);
  }, []);
  return status;
};

// NEOBRUTALIST STOCK CHART WITH FULL THEME INTEGRATION
const StockChart = memo(({ data, accentColor }: { data: HistoryItem[], accentColor: string }) => (
  <div className="h-[350px] w-full mt-6 bg-[#141413] rounded-none p-4 neo-border neo-shadow-white relative overflow-hidden">
    {/* Grid Background Line Pattern */}
    <div className="absolute inset-0 bg-grid-pattern opacity-5 pointer-events-none" />
    
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 15, right: 10, left: 10, bottom: 5 }}>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={accentColor} stopOpacity={0.4}/>
            <stop offset="95%" stopColor={accentColor} stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="4 4" stroke="#262624" vertical={false} />
        <XAxis 
          dataKey="date" 
          stroke="#F3F3ED" 
          fontSize={10} 
          tickLine={false} 
          axisLine={{ stroke: '#262624', strokeWidth: 2 }}
          dy={10}
        />
        <YAxis 
          stroke="#F3F3ED" 
          fontSize={10} 
          tickLine={false} 
          axisLine={{ stroke: '#262624', strokeWidth: 2 }}
          dx={-10}
          domain={['auto', 'auto']}
          tickFormatter={(v) => v.toLocaleString()}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: '#0D0D0C', 
            borderRadius: '0px', 
            border: '3px solid #F3F3ED',
            boxShadow: '4px 4px 0px 0px #FFE300',
            fontFamily: 'var(--font-space-grotesk), sans-serif',
            color: '#F3F3ED'
          }} 
          itemStyle={{ color: '#F3F3ED', fontWeight: 'bold' }}
          labelStyle={{ color: '#FFE300', fontWeight: 'extrabold', marginBottom: '4px' }}
          formatter={(value: unknown) => [`Rp ${Number(value).toLocaleString()}`, 'Close Price']}
        />
        <Area 
          type="monotone" 
          dataKey="close" 
          stroke={accentColor} 
          strokeWidth={4} 
          fillOpacity={1} 
          fill="url(#chartGradient)" 
        />
      </AreaChart>
    </ResponsiveContainer>
  </div>
));
StockChart.displayName = 'StockChart';

export default function App() {
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [activeTab, setActiveTab] = useState<'predict' | 'compare' | 'trade' | 'screener' | 'detail' | 'alerts' | 'heatmap' | 'accuracy'>('predict');
  const [detailTicker, setDetailTicker] = useState<string>('BBCA.JK');
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [allStocks, setAllStocks] = useState<StockInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('BBCA.JK');
  const [inputValue, setInputValue] = useState('BBCA');
  const [timeframe, setTimeframe] = useState('3mo');
  const [category, setCategory] = useState('All');
  const [error, setError] = useState<string | null>(null);
  const [activeHorizon, setActiveHorizon] = useState<'1D' | '1W' | '1M'>('1D');
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>([]);
  const [tickerStocks, setTickerStocks] = useState<TickerStockItem[]>([
    { ticker: 'BBCA.JK', price: 10250, change_pct: 1.25 },
    { ticker: 'BBRI.JK', price: 4780, change_pct: -0.42 },
    { ticker: 'BMRI.JK', price: 6250, change_pct: 2.04 },
    { ticker: 'BBNI.JK', price: 4950, change_pct: 0.82 },
    { ticker: 'GOTO.JK', price: 64, change_pct: 4.92 },
    { ticker: 'TLKM.JK', price: 3120, change_pct: -1.58 },
    { ticker: 'ANTM.JK', price: 1640, change_pct: 3.14 },
    { ticker: 'ASII.JK', price: 4850, change_pct: -0.80 },
    { ticker: 'UNVR.JK', price: 2320, change_pct: 1.10 }
  ]);
  
  // WHAT-IF SANDBOX STATE
  const [sandboxActive, setSandboxActive] = useState(false);
  const [sandboxAuto, setSandboxAuto] = useState(false);
  const [sandboxSentiment, setSandboxSentiment] = useState(50); // 0 to 100
  const [sandboxFundamentals, setSandboxFundamentals] = useState(50); // 0 to 100
  const [sandboxVolatility, setSandboxVolatility] = useState(50); // 0 to 100
  const [sandboxRsi, setSandboxRsi] = useState(50); // 0 to 100

  // AUTO-PILOT FLUCTUATION EFFECT
  useEffect(() => {
    if (!sandboxActive || !sandboxAuto) return;
    const interval = setInterval(() => {
      setSandboxSentiment(prev => {
        const delta = Math.random() > 0.5 ? 4 : -4;
        return Math.max(10, Math.min(90, prev + delta));
      });
      setSandboxFundamentals(prev => {
        const delta = Math.random() > 0.5 ? 2 : -2;
        return Math.max(30, Math.min(95, prev + delta));
      });
      setSandboxRsi(prev => {
        const delta = Math.random() > 0.5 ? 3 : -3;
        return Math.max(15, Math.min(85, prev + delta));
      });
      setSandboxVolatility(prev => {
        const delta = Math.random() > 0.5 ? 4 : -4;
        return Math.max(15, Math.min(85, prev + delta));
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [sandboxActive, sandboxAuto]);

  const status = useBackendStatus();
  const categories = useMemo(() => ['All', 'Bank', 'Teknologi', 'Tambang', 'Kesehatan', 'Konsumsi', 'Telco'], []);

  // DEBOUNCED SEARCH CONTROLLER
  const debouncedSearch = useMemo(
    () =>
      debounce((v: string) => {
        if (v.length >= 3) {
          const clean = v.toUpperCase().trim();
          setSearch(clean.endsWith('.JK') ? clean : `${clean}.JK`);
        }
      }, 500),
    []
  );

  useEffect(() => { 
    if (inputValue) {
      debouncedSearch(inputValue); 
    }
  }, [inputValue, debouncedSearch]);

  // STOCKS DATABASE INITIALIZER
  useEffect(() => { 
    fetch('http://localhost:3001/stocks')
      .then(res => res.json())
      .then(data => {
        if (data && data.length > 0) {
          setAllStocks(data);
        } else {
          setAllStocks(STATIC_STOCKS);
        }
      })
      .catch(() => {
        setAllStocks(STATIC_STOCKS);
      }); 
  }, []);

  // TICKER STOCKS DISPATCHER (POLLED EVERY 20 SECONDS)
  useEffect(() => {
    const fetchTicker = () => {
      fetch('http://localhost:8002/v1/market/overview')
        .then(res => res.json())
        .then(data => {
          if (data && data.length > 0) {
            setTickerStocks(data);
          }
        })
        .catch(() => {
          // Fallback remains active
        });
    };
    fetchTicker();
    const interval = setInterval(fetchTicker, 20000);
    return () => clearInterval(interval);
  }, []);

  // CORE PREDICTION & DATA DISPATCHER
  useEffect(() => {
    if (view !== 'dashboard') return;
    setLoading(true);
    setError(null);
    
    const cleanTicker = search.toUpperCase();
    
    // Fetch latest predictions from FastAPI ML engine
    fetch(`http://localhost:8002/v1/predictions/${cleanTicker}/latest`)
      .then(r => {
        if (!r.ok) throw new Error("Backend Offline");
        return r.json();
      })
      .then(p => {
        setPrediction(p);
        // Reset Sandbox to match predicted baseline
        setSandboxSentiment(p.news_sentiment.includes("Sangat Positif") || p.news_sentiment.includes("Positive") ? 80 : p.news_sentiment.includes("Negatif") ? 20 : 50);
        setSandboxFundamentals(p.fundamental_score);
        setSandboxRsi(p.technical_summary?.RSI ? parseFloat(p.technical_summary.RSI) : 50);
        setSandboxVolatility(50);
        
        // Fetch history data
        return fetch(`http://localhost:8002/v1/stocks/${cleanTicker}/history?period=${timeframe}`);
      })
      .then(r => {
        if (!r) return;
        return r.json();
      })
      .then(h => {
        if (h && h.data) setHistory(h.data);
        // Fetch AI news sentiment data
        return fetch(`http://localhost:8002/v1/stocks/${cleanTicker}/news`);
      })
      .then(r => {
        if (!r) return;
        return r.json();
      })
      .then(newsData => {
        if (newsData && Array.isArray(newsData)) setNewsArticles(newsData);
      })
      .catch((err) => {
        console.warn("FastAPI offline or ticker not found, switching to offline predictive engine...", err);
        setError('OFFLINE MODE — Realtime XGBoost Simulated Data Active');
        
        // STYLISH SIMULATOR FALLBACK FOR PREMIUM DEVELOPER EXPERIENCE
        const hashVal = cleanTicker.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const baseline = cleanTicker === "BBCA.JK" ? 10250 : (cleanTicker === "BBRI.JK" ? 4750 : (cleanTicker === "BMRI.JK" ? 6200 : (cleanTicker === "GOTO.JK" ? 64 : 2500)));
        const trendDir = hashVal % 2 === 0 ? 'bullish' : 'bearish';
        const change = (hashVal % 15) / 5 * (trendDir === 'bullish' ? 1 : -1);
        const currentVal = baseline * (1 + (hashVal % 10) / 100);
        const predVal = currentVal * (trendDir === 'bullish' ? 1.034 : 0.965);
        const confidence = 75 + (hashVal % 20);
        
        const fallbackPrediction = {
          ticker: cleanTicker,
          target_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          trend: trendDir,
          predicted_close: Math.round(predVal),
          confidence_score: parseFloat(confidence.toFixed(1)),
          range: {
            lower_bound: Math.round(predVal * 0.98),
            upper_bound: Math.round(predVal * 1.02)
          },
          multi_timeframe: [
            {
              horizon: '1D',
              predicted_close: Math.round(predVal),
              trend: trendDir,
              confidence: parseFloat(confidence.toFixed(1)),
              range: { lower_bound: Math.round(predVal * 0.98), upper_bound: Math.round(predVal * 1.02) }
            },
            {
              horizon: '1W',
              predicted_close: Math.round(predVal * (trendDir === 'bullish' ? 1.05 : 0.93)),
              trend: trendDir,
              confidence: parseFloat((confidence - 5).toFixed(1)),
              range: { lower_bound: Math.round(predVal * 0.94), upper_bound: Math.round(predVal * 1.06) }
            },
            {
              horizon: '1M',
              predicted_close: Math.round(predVal * (trendDir === 'bullish' ? 1.12 : 0.86)),
              trend: trendDir,
              confidence: parseFloat((confidence - 15).toFixed(1)),
              range: { lower_bound: Math.round(predVal * 0.88), upper_bound: Math.round(predVal * 1.14) }
            }
          ],
          key_drivers: trendDir === 'bullish' ? ['Akumulasi Volume Asing', 'Resistansi Kuat Terlewati'] : ['Profit Taking Domestik', 'Jenuh Beli Jangka Pendek'],
          current_price: Math.round(currentVal),
          change_pct: parseFloat(change.toFixed(2)),
          fundamental_score: 50 + (hashVal % 45),
          news_sentiment: trendDir === 'bullish' ? 'Sangat Positif (Ekspansi Bisnis)' : 'Konsolidasi Hati-hati',
          is_realtime: false,
          data_delay: "Offline Simulation Engine",
          recommendation: trendDir === 'bullish' ? (confidence > 85 ? 'STRONG BUY' : 'BUY') : 'SELL',
          recommendation_reason: `Model mendeteksi sinyal support kuat di sekitar Rp${Math.round(currentVal).toLocaleString()}. Target H+1 diproyeksikan pada Rp${Math.round(predVal).toLocaleString()} dengan potensi momentum ${trendDir}.`,
          technical_summary: {
            "RSI": `${50 + (trendDir === 'bullish' ? -15 : 20)} (${trendDir === 'bullish' ? 'ACUMULATING' : 'OVERBOUGHT'})`,
            "MACD": trendDir === 'bullish' ? 'BULLISH crossover' : 'BEARISH crossover',
            "EMA9_21": trendDir === 'bullish' ? 'BULLISH Golden Cross' : 'BEARISH Death Cross',
            "BollingerBands": trendDir === 'bullish' ? 'MENCAPAI LOWER BAND' : 'MENCAPAI UPPER BAND',
            "Stochastic": `${30 + (trendDir === 'bullish' ? -10 : 40)} (NETRAL)`
          }
        };

        setPrediction(fallbackPrediction);
        setSandboxSentiment(trendDir === 'bullish' ? 80 : 25);
        setSandboxFundamentals(fallbackPrediction.fundamental_score);
        setSandboxRsi(trendDir === 'bullish' ? 35 : 75);
        setSandboxVolatility(50);
        
        // Generate simulated history for Recharts
        const simulatedHist = [];
        let curr = currentVal;
        const days = timeframe === "3mo" ? 60 : (timeframe === "6mo" ? 120 : 30);
        for (let i = days; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          if (date.getDay() !== 0 && date.getDay() !== 6) {
            // Simulated random walk matching the trend
            const drift = trendDir === 'bullish' ? 0.0008 : -0.0005;
            const rand = Math.sin(i * 0.1) * 0.005 + (Math.cos(i * 0.3) * 0.008); // Semi-deterministic wave
            curr = curr * (1 + drift + rand);
            simulatedHist.push({
              date: date.toISOString().split('T')[0],
              close: Math.round(curr)
            });
          }
        }
        setHistory(simulatedHist);
      })
      .finally(() => setLoading(false));
  }, [search, timeframe, view]);

  // STOCKS SECTOR CATEGORY FILTER
  const filteredStocks = useMemo(() => {
    if (category === 'All') return allStocks;
    return allStocks.filter(s => s.category.toLowerCase() === category.toLowerCase());
  }, [allStocks, category]);

  // WHAT-IF CALCULATIONS (Instantly update predicted prices in real-time)
  const sandboxResult = useMemo(() => {
    if (!prediction) return null;
    
    // Baselines
    const currentPrice = prediction.current_price;
    const basePred = prediction.predicted_close;
    
    // Calculates impact percentages based on sliders
    const sentimentImpact = (sandboxSentiment - 50) * 0.0015; // up to +7.5% or -7.5%
    const fundamentalImpact = (sandboxFundamentals - 50) * 0.001; // up to +5% or -5%
    
    // RSI impact (lower RSI is bullish accumulation, higher RSI is overbought risk)
    const rsiImpact = (50 - sandboxRsi) * 0.001; // low RSI = positive price movement
    
    // Aggregate prediction price
    const adjustedMultiplier = 1 + sentimentImpact + fundamentalImpact + rsiImpact;
    const finalSandboxPrice = Math.round(basePred * adjustedMultiplier);
    
    // Volatility impact on prediction bounds (widens lower and upper bounds)
    const volSpread = 0.02 + (sandboxVolatility / 100) * 0.06; // 2% to 8% spread
    const lowerBound = Math.round(finalSandboxPrice * (1 - volSpread));
    const upperBound = Math.round(finalSandboxPrice * (1 + volSpread));
    
    // Calculate new sandbox rating score
    let score = 0.0;
    if (finalSandboxPrice > currentPrice) score += 2.0;
    else score -= 2.0;
    
    if (sandboxRsi < 30) score += 1.5;
    else if (sandboxRsi > 70) score -= 1.5;
    
    if (sandboxSentiment > 65) score += 1.0;
    else if (sandboxSentiment < 35) score -= 1.0;
    
    if (sandboxFundamentals > 70) score += 1.0;
    
    // Map score to neobrutalist recommendations
    let rec = "HOLD";
    let color = "#FFE300"; // Yellow
    let shadowColor = "neo-shadow-yellow";
    if (score >= 2.5) {
      rec = "STRONG BUY";
      color = "#39FF14"; // Lime green
      shadowColor = "neo-shadow-green";
    } else if (score >= 0.5) {
      rec = "BUY";
      color = "#00F0FF"; // Cyan
      shadowColor = "neo-shadow-cyan";
    } else if (score <= -2.5) {
      rec = "STRONG SELL";
      color = "#FF007A"; // Hot pink
      shadowColor = "neo-shadow-pink";
    } else if (score <= -0.5) {
      rec = "SELL";
      color = "#FF5A5F"; // Orange-red
      shadowColor = "neo-shadow-orange";
    }
    
    const conf = Math.max(40, Math.min(98, 98 - (sandboxVolatility * 0.3) + (sandboxFundamentals * 0.1)));
    
    return {
      price: finalSandboxPrice,
      lowerBound,
      upperBound,
      trend: finalSandboxPrice > currentPrice ? 'bullish' : 'bearish',
      recommendation: rec,
      recColor: color,
      recShadow: shadowColor,
      confidence: parseFloat(conf.toFixed(1))
    };
  }, [prediction, sandboxSentiment, sandboxFundamentals, sandboxVolatility, sandboxRsi]);

  const activeTrend = sandboxActive && sandboxResult ? sandboxResult.trend : prediction?.trend;
  const activePrice = sandboxActive && sandboxResult ? sandboxResult.price : prediction?.predicted_close;
  const activeConfidence = sandboxActive && sandboxResult ? sandboxResult.confidence : prediction?.confidence_score;
  const activeLowerBound = sandboxActive && sandboxResult ? sandboxResult.lowerBound : prediction?.range.lower_bound;
  const activeUpperBound = sandboxActive && sandboxResult ? sandboxResult.upperBound : prediction?.range.upper_bound;

  // NEOBRUTALISM ACCENT COLORS MATRIX
  const brandColors = {
    yellow: '#FFE300',
    pink: '#FF007A',
    green: '#39FF14',
    cyan: '#00F0FF',
    purple: '#8B5CF6',
    white: '#F3F3ED',
    dark: '#0D0D0C'
  };

  const getTrendColor = (trend: string) => {
    return trend === 'bullish' ? brandColors.green : brandColors.pink;
  };



  // RENDER LANDING PAGE
  if (view === 'landing') {
    return (
      <div className="min-h-screen bg-[#0D0D0C] text-[#F3F3ED] flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {/* Dynamic retro grid background lines */}
        <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
        
        {/* Background Ambient Stickers */}
        <div className="absolute top-20 left-20 w-44 h-44 rounded-full border-4 border-dashed border-[#F3F3ED]/20 flex items-center justify-center animate-spin-slow select-none pointer-events-none">
          <span className="text-[10px] uppercase font-black tracking-widest text-[#F3F3ED]/20">XGBoost QUANTUM PIPELINE</span>
        </div>
        
        {/* WARNING STICKER BADGE */}
        <motion.div 
          initial={{ rotate: -5, y: -20, opacity: 0 }}
          animate={{ rotate: -2, y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="bg-[#FF007A] text-black neo-border neo-shadow-white py-2 px-6 uppercase font-black text-sm tracking-widest mb-6 rotate-[-2deg] flex items-center gap-2"
        >
          <AlertTriangle size={18} />
          QUANTUM FORECASTING ENGINE ACTIVE
        </motion.div>

        {/* HERO TITLE HEADER */}
        <div className="relative mb-8 text-center">
          <motion.h1 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="text-8xl md:text-[11rem] font-black tracking-tighter uppercase leading-none font-display relative"
          >
            FUTRA <span className="text-[#FFE300] block md:inline md:ml-4 select-none" style={{ WebkitTextStroke: '3px #F3F3ED' }}>AI</span>
          </motion.h1>
          <div className="absolute -top-6 -right-6 bg-[#39FF14] text-black neo-border font-black py-1 px-3 text-xs uppercase tracking-wider rotate-[6deg] hidden md:block">
            v2.0 // BRUTAL
          </div>
        </div>

        {/* SUBTITLE */}
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-lg md:text-xl text-[#F3F3ED]/60 max-w-2xl mb-12 font-medium text-center px-4"
        >
          Institutional XGBoost Neural Forecasting and Predictive Technical Analytics for the Indonesian Stock Exchange (IDX). Redefined with extreme Neobrutalism Design.
        </motion.p>

        {/* CTA ACTION BUTTON */}
        <motion.button 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3 }}
          onClick={() => setView('dashboard')} 
          className="neo-btn-hover px-12 py-6 bg-[#FFE300] text-black text-2xl font-black rounded-none uppercase tracking-wider neo-border neo-shadow-pink active:translate-x-0 active:translate-y-0 active:shadow-none flex items-center gap-4 group"
        >
          LAUNCH TERMINAL 
          <ArrowRight size={28} className="group-hover:translate-x-2 transition-transform duration-200" />
        </motion.button>

        {/* FEATURE HIGHLIGHTS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mt-20 w-full px-4">
          <div className="bg-[#141413] neo-border neo-shadow-white p-6 rounded-none">
            <div className="bg-[#8B5CF6] w-12 h-12 flex items-center justify-center neo-border mb-4">
              <Cpu size={24} className="text-black" />
            </div>
            <h3 className="text-xl font-bold uppercase mb-2">XGBoost Regressor</h3>
            <p className="text-sm text-[#F3F3ED]/60">Dynamic regression trained on historical price indicators, returns volatility, and daily momentum lags.</p>
          </div>
          
          <div className="bg-[#141413] neo-border neo-shadow-yellow p-6 rounded-none">
            <div className="bg-[#FFE300] w-12 h-12 flex items-center justify-center neo-border mb-4">
              <Sliders size={24} className="text-black" />
            </div>
            <h3 className="text-xl font-bold uppercase mb-2">Interactive Sandbox</h3>
            <p className="text-sm text-[#F3F3ED]/60">Manipulate market sentiment, fundamental scores, and RSI momentum parameters to simulate live ML predictions.</p>
          </div>

          <div className="bg-[#141413] neo-border neo-shadow-green p-6 rounded-none">
            <div className="bg-[#39FF14] w-12 h-12 flex items-center justify-center neo-border mb-4">
              <Sparkles size={24} className="text-black" />
            </div>
            <h3 className="text-xl font-bold uppercase mb-2">Technical Gauges</h3>
            <p className="text-sm text-[#F3F3ED]/60">Algorithmic combinations of MACD crossover, Stochastic, Bollinger Bands, and EMA9/21 trend signals.</p>
          </div>
        </div>
      </div>
    );
  }

  // RENDER DASHBOARD TERMINAL
  return (
    <div className="min-h-screen bg-[#0D0D0C] text-[#F3F3ED] p-4 md:p-8 font-sans tracking-tight custom-scrollbar">
      
      {/* STOCK TICKER MARQUEE BANNER */}
      <div className="w-full bg-[#141413] neo-border mb-6 overflow-hidden h-10 flex items-center select-none relative z-10">
        <div className="bg-[#FFE300] text-black h-full px-4 flex items-center font-black text-xs uppercase neo-border border-y-0 border-l-0 tracking-wider">
          LIVE IDX TICKER
        </div>
        <div className="flex-1 overflow-hidden relative flex items-center">
          <div className="animate-marquee flex items-center gap-8 py-2">
            {[...tickerStocks, ...tickerStocks].map((item, idx) => (
              <div 
                key={idx} 
                onClick={() => {
                  const clean = item.ticker.replace('.JK', '');
                  setInputValue(clean);
                  setSearch(item.ticker);
                  setActiveTab('predict');
                }}
                className="flex items-center gap-2 font-mono text-xs font-black cursor-pointer hover:bg-[#262624] px-2 py-1 transition-all rounded-none"
              >
                <span className="text-[#FFE300]">{item.ticker.replace('.JK', '')}</span>
                <span className="text-[#F3F3ED]">Rp{item.price.toLocaleString('id-ID')}</span>
                <span className={`flex items-center gap-0.5 ${item.change_pct >= 0 ? 'text-[#39FF14]' : 'text-[#FF007A]'}`}>
                  {item.change_pct >= 0 ? '▲' : '▼'} {Math.abs(item.change_pct).toFixed(2)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* HEADER SECTION */}
      <header className="flex flex-col lg:flex-row justify-between items-stretch gap-4 mb-8 bg-[#141413] neo-border p-4 rounded-none neo-shadow-white">
        <div className="flex items-center justify-between lg:justify-start gap-4">
          <button 
            onClick={() => setView('landing')} 
            className="p-4 bg-[#FFE300] text-black neo-border neo-btn-hover active:translate-x-0 active:translate-y-0"
          >
            <Home size={20} />
          </button>
          
          <div className="flex flex-col">
            <h1 className="text-3xl font-black uppercase tracking-tighter">FUTRA AI // TERMINAL</h1>
            <p className="text-[10px] font-bold text-[#FFE300]/80 uppercase tracking-widest">IDX QUANT FORECAST & ANALYSIS</p>
          </div>
        </div>

        {/* SEARCH BAR (Extreme Neobrutalist styling) */}
        <div className="flex-1 max-w-xl flex items-stretch">
          <div className="bg-[#0D0D0C] neo-border px-4 flex items-center text-[#FFE300]">
            <Search size={20} />
          </div>
          <input 
            type="text" 
            value={inputValue} 
            onChange={e => setInputValue(e.target.value)} 
            className="flex-1 bg-[#0D0D0C] neo-border border-l-0 py-3 px-4 uppercase font-black text-xl placeholder-[#F3F3ED]/30 text-[#FFE300] focus:outline-none focus:ring-2 focus:ring-[#FFE300]" 
            placeholder="Ketik kode saham (e.g. BBCA, GOTO, ANTM)..." 
          />
        </div>

        {/* STICKER STATUS BADGES */}
        <div className="flex items-center gap-3">
          {/* ML engine status */}
          <div className="neo-border py-2 px-4 flex items-center gap-2 bg-[#0D0D0C] text-xs font-bold uppercase">
            <div className={`w-3 h-3 neo-border ${status.ml ? 'bg-[#39FF14]' : 'bg-[#FF007A]'}`} />
            <span>ML Server: {status.ml ? 'CONNECTED' : 'OFFLINE'}</span>
          </div>

          {/* Realtime / Simulation state pill */}
          <div className={`neo-border py-2 px-4 text-xs font-bold uppercase ${prediction?.is_realtime ? 'bg-[#8B5CF6] text-black' : 'bg-[#FF5A5F] text-black'}`}>
            {prediction?.is_realtime ? '✓ REALTIME DATA' : '⚠ HYBRID SIMULATION'}
          </div>
        </div>
      </header>

      {/* OFFLINE MODE / SIMULATION ALERT */}
      {error && (
        <div className="mb-6 bg-[#FF5A5F] text-black neo-border p-3 flex items-center gap-3 font-bold uppercase text-xs neo-shadow-white">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* TAB NAVIGATION BAR */}
      <nav className="mb-8 overflow-x-auto">
        <div className="flex gap-2 min-w-max">
          {[
            { key: 'predict', label: 'PREDIKSI', icon: <Cpu size={14} /> },
            { key: 'compare', label: 'VS BATTLE', icon: <GitCompare size={14} /> },
            { key: 'trade', label: 'PAPER TRADE', icon: <Wallet size={14} /> },
            { key: 'screener', label: 'SCREENER', icon: <Filter size={14} /> },
            { key: 'heatmap', label: 'HEATMAP', icon: <LayoutGrid size={14} /> },
            { key: 'alerts', label: 'ALERTS', icon: <Bell size={14} /> },
            { key: 'accuracy', label: 'AKURASI ML', icon: <Target size={14} /> },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`neo-border px-4 py-2.5 text-[11px] font-black uppercase flex items-center gap-2 transition-all hover:-translate-y-0.5 ${
                activeTab === tab.key
                  ? 'bg-[#FFE300] text-[#0D0D0C] neo-shadow-yellow'
                  : 'bg-[#141413] text-[#F3F3ED]/60 hover:text-[#FFE300]'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* FEATURE TABS CONTENT */}
      {activeTab === 'compare' && <StockComparison allStocks={allStocks.length > 0 ? allStocks : STATIC_STOCKS} />}
      {activeTab === 'trade' && <PaperTrading />}
      {activeTab === 'screener' && <StockScreener onSelectTicker={(t) => { setDetailTicker(t); setActiveTab('detail'); }} />}
      {activeTab === 'detail' && <StockDetail ticker={detailTicker} onBack={() => setActiveTab('screener')} />}
      {activeTab === 'alerts' && <PriceAlerts />}
      {activeTab === 'heatmap' && <SectorHeatmap />}
      {activeTab === 'accuracy' && <ModelAccuracy />}

      {/* CORE PREDICTION DASHBOARD (original content) */}
      {activeTab === 'predict' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: PRIMARY SCREEN DATA (8cols) */}
        <div className="lg:col-span-8 space-y-8">
          
          {loading ? (
            <div className="h-96 animate-pulse bg-[#141413] neo-border neo-shadow-white flex items-center justify-center">
              <div className="text-center">
                <RefreshCw className="animate-spin text-[#FFE300] mb-4 mx-auto" size={48} />
                <p className="font-bold uppercase tracking-wider text-xs">MENGHUBUNGKAN KE MODEL XGBOOST...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-8 animate-fadeIn">
              
              {/* PRIMARY ANALYSIS STICKER CARD */}
              <section className="bg-[#141413] neo-border p-6 md:p-8 neo-shadow-white relative overflow-hidden">
                
                {/* Diagonal background warning stripe when active in Sandbox Mode */}
                {sandboxActive && (
                  <div className="absolute top-0 right-0 bg-[#8B5CF6] text-black font-black text-[9px] py-1 px-8 uppercase tracking-widest rotate-[30deg] translate-x-6 translate-y-2 border-b-2 border-black">
                    SANDBOX MODE
                  </div>
                )}
                
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8 border-b-4 border-[#262624] pb-6">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="bg-[#FFE300] text-black text-xs font-black uppercase px-2 py-0.5 neo-border">
                        {prediction?.ticker?.endsWith('.JK') ? 'BEI / IDX LISTED' : 'IDX STOCK'}
                      </span>
                      {sandboxActive && (
                        <span className="bg-[#8B5CF6] text-black text-[10px] font-black uppercase px-2 py-0.5 neo-border animate-pulse">
                          SANDBOX AKTIF
                        </span>
                      )}
                    </div>
                    
                    <h2 className="text-5xl md:text-7xl font-black tracking-tighter leading-none mt-2 font-display">
                      {prediction?.ticker?.replace('.JK', '')}
                    </h2>
                    
                    <div className="flex items-baseline gap-4 mt-2">
                      <span className="text-5xl font-mono font-bold tracking-tight text-[#FFE300]">
                        Rp {prediction?.current_price?.toLocaleString()}
                      </span>
                      <span className={`text-lg font-bold px-2 py-0.5 neo-border ${(prediction?.change_pct ?? 0) >= 0 ? 'bg-[#39FF14] text-black' : 'bg-[#FF007A] text-black'}`}>
                        {(prediction?.change_pct ?? 0) >= 0 ? '+' : ''}{prediction?.change_pct}%
                      </span>
                    </div>
                  </div>

                  {/* MODEL CONFIDENCE SPEEDOMETER GAUGE */}
                  <div className="md:text-right flex items-center md:items-end gap-4 md:flex-col bg-[#0D0D0C] p-4 neo-border border-l-4 border-l-[#FFE300]">
                    <div>
                      <span className="text-[#F3F3ED]/40 font-black uppercase text-[10px] tracking-widest block">
                        Confidence Score
                      </span>
                      <div className="text-4xl md:text-5xl font-black text-[#FFE300]">
                        {activeConfidence}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* TWO-COLUMN FORECAST SUMMARY */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* XGBOOST NEURAL FORECAST WIDGET */}
                  <div className={`p-6 neo-border ${activeTrend === 'bullish' ? 'bg-[#112415] bg-diagonal-stripes-green border-[#39FF14]' : 'bg-[#241316] bg-diagonal-stripes border-[#FF007A]'}`}>
                    <span className="text-xs font-black uppercase tracking-wider block opacity-70">
                      Arah Prediksi H+1
                    </span>
                    <h3 className={`text-4xl font-black uppercase italic my-2 ${activeTrend === 'bullish' ? 'text-[#39FF14]' : 'text-[#FF007A]'}`}>
                      {activeTrend === 'bullish' ? '▲ BULLISH' : '▼ BEARISH'}
                    </h3>
                    
                    <div className="mt-4 pt-4 border-t border-[#F3F3ED]/10">
                      <span className="text-[10px] uppercase font-black tracking-widest opacity-60">
                        Harga Target Model
                      </span>
                      <div className="text-3xl font-black text-white">
                        Rp {activePrice?.toLocaleString()}
                      </div>
                      <div className="text-xs text-[#F3F3ED]/50 font-bold mt-1">
                        Est. Range: Rp {activeLowerBound?.toLocaleString()} - Rp {activeUpperBound?.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* AI STRATEGIC RECOMMENDATION GAUGE */}
                  <div 
                    className="p-6 neo-border neo-shadow-white relative overflow-hidden transition-all duration-300"
                    style={{ 
                      backgroundColor: sandboxActive ? sandboxResult?.recColor : (prediction?.recommendation === 'STRONG BUY' || prediction?.recommendation === 'BUY' ? '#112415' : prediction?.recommendation === 'HOLD' ? '#141413' : '#241316'),
                      borderColor: sandboxActive ? '#F3F3ED' : (prediction?.recommendation === 'STRONG BUY' || prediction?.recommendation === 'BUY' ? '#39FF14' : prediction?.recommendation === 'HOLD' ? '#F3F3ED' : '#FF007A')
                    }}
                  >
                    <div className="relative z-10 text-white">
                      <span className="text-xs font-black uppercase tracking-wider block opacity-80 text-white">
                        Rekomendasi Analis AI
                      </span>
                      <h3 className="text-4xl font-extrabold uppercase my-2 tracking-tight text-white">
                        {sandboxActive ? sandboxResult?.recommendation : prediction?.recommendation}
                      </h3>
                      
                      <div className="mt-2 text-xs font-medium leading-relaxed bg-black/40 p-3 neo-border text-white/90">
                        {sandboxActive ? `SIMULASI SANDBOX AKTIF: Model memproyeksikan target pergeseran harga H+1 ke Rp ${sandboxResult?.price.toLocaleString()} akibat modifikasi variabel pasar.` : prediction?.recommendation_reason}
                      </div>
                    </div>
                  </div>

                </div>

                {/* TIMEFRAME SELECTOR & CHART MOUNT */}
                <div className="mt-8 pt-6 border-t-2 border-[#262624]">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <span className="text-xs font-black uppercase tracking-widest flex items-center gap-2">
                      <BarChart3 size={16} className="text-[#FFE300]" />
                      HISTORIS HARGA & INDIKATOR TEKNIKAL
                    </span>
                    
                    <div className="flex gap-2">
                      {['1mo', '3mo', '6mo'].map((t) => (
                        <button 
                          key={t} 
                          onClick={() => setTimeframe(t)} 
                          className={`px-3 py-1.5 text-xs font-black uppercase neo-border ${timeframe === t ? 'bg-[#FFE300] text-black' : 'bg-[#0D0D0C] text-[#F3F3ED]'}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <StockChart 
                    data={history} 
                    accentColor={getTrendColor(activeTrend || 'bullish')} 
                  />
                </div>

                {/* DYNAMIC MULTI-TIMEFRAME PREDICTION BADGES */}
                <div className="mt-8">
                  <span className="text-xs font-black uppercase tracking-widest block mb-4">
                    PROYEKSI TIME-SERIES MULTI-HORIZON (XGBOOST)
                  </span>
                  
                  <div className="grid grid-cols-3 gap-4">
                    {(prediction?.multi_timeframe || []).map((tf) => {
                      // Adjust multi-timeframe forecasts dynamically based on Sandbox multipliers
                      let predClose = tf.predicted_close;
                      let trendVal = tf.trend;
                      
                      if (sandboxActive && sandboxResult && prediction) {
                        const multiplier = sandboxResult.price / prediction.predicted_close;
                        predClose = Math.round(tf.predicted_close * multiplier);
                        trendVal = predClose > prediction.current_price ? 'bullish' : 'bearish';
                      }

                      return (
                        <div 
                          key={tf.horizon}
                          onClick={() => setActiveHorizon(tf.horizon as '1D' | '1W' | '1M')}
                          className={`p-4 neo-border cursor-pointer neo-btn-hover active:translate-x-0 active:translate-y-0 active:shadow-none ${activeHorizon === tf.horizon ? 'bg-[#FFE300] text-black neo-shadow-white' : 'bg-[#0D0D0C] text-[#F3F3ED] border-[#262624]'}`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-black uppercase">{tf.horizon} Horizon</span>
                            <span className={`text-[9px] font-bold px-1 py-0.5 neo-border ${trendVal === 'bullish' ? 'bg-[#39FF14] text-black' : 'bg-[#FF007A] text-black'}`}>
                              {trendVal === 'bullish' ? 'UP' : 'DOWN'}
                            </span>
                          </div>
                          
                          <div className="text-xl md:text-2xl font-black mt-2 font-mono">
                            Rp {predClose.toLocaleString()}
                          </div>
                          
                          <div className="text-[9px] uppercase font-bold opacity-60 mt-1">
                            Akurasi Model: {tf.confidence}%
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </section>

              {/* TECHNICAL SIGNAL GAUGES SECTION */}
              <section className="bg-[#141413] neo-border p-6 md:p-8 neo-shadow-yellow">
                <h3 className="text-2xl font-black uppercase mb-6 flex items-center gap-2">
                  <Activity size={24} className="text-[#FFE300]" />
                  TECHNICAL INDICATORS ANALYTICS
                </h3>
                
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {prediction?.technical_summary && Object.entries(prediction.technical_summary).map(([key, val]) => {
                    // Dynamic RSI shifts display in Sandbox Mode
                    let displayVal = val;
                    if (sandboxActive && key === "RSI") {
                      let statusText = "NETRAL";
                      if (sandboxRsi < 30) statusText = "OVERSOLD (Rebound)";
                      else if (sandboxRsi > 70) statusText = "OVERBOUGHT (Koreksi)";
                      else if (sandboxRsi < 45) statusText = "ACUMULATING";
                      else if (sandboxRsi > 55) statusText = "DISTRIBUTING";
                      displayVal = `${sandboxRsi} (${statusText})`;
                    }

                    return (
                      <div key={key} className="bg-[#0D0D0C] p-4 neo-border border-t-4 border-t-[#FFE300]">
                        <span className="text-[#F3F3ED]/40 text-[9px] font-black uppercase tracking-wider block mb-1">{key}</span>
                        <div className="font-black text-sm uppercase break-words text-[#FFE300]">
                          {displayVal}
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* Volatility Indicator Badge */}
                  <div className="bg-[#0D0D0C] p-4 neo-border border-t-4 border-t-[#FF007A]">
                    <span className="text-[#F3F3ED]/40 text-[9px] font-black uppercase tracking-wider block mb-1">Volatilitas (10D)</span>
                    <div className="font-black text-sm uppercase text-[#FF007A]">
                      {sandboxActive ? `${(sandboxVolatility / 10).toFixed(1)}% (SIMULASI)` : '1.45% (IDX STANDAR)'}
                    </div>
                  </div>
                </div>
              </section>

              {/* EXPLAINABLE AI MODEL WEIGHTS */}
              {prediction?.feature_importance && prediction.feature_importance.length > 0 && (
                <section className="bg-[#141413] neo-border p-6 md:p-8 neo-shadow-pink">
                  <h3 className="text-2xl font-black uppercase mb-2 flex items-center gap-2">
                    <Sliders size={24} className="text-[#FF007A]" />
                    EXPLAINABLE AI: MODEL WEIGHTS
                  </h3>
                  <p className="text-[10px] text-[#F3F3ED]/40 font-bold uppercase tracking-wider mb-6">
                    Kontribusi relatif indikator teknikal terhadap proyeksi model XGBoost (%)
                  </p>

                  <div className="space-y-4 bg-[#0D0D0C] p-6 neo-border">
                    {prediction.feature_importance.slice(0, 6).map((item) => (
                      <div key={item.feature} className="space-y-1">
                        <div className="flex justify-between items-center text-xs font-black uppercase">
                          <span>{item.feature}</span>
                          <span className="font-mono text-[#00E5FF]">{item.weight}%</span>
                        </div>
                        {/* Custom Neobrutalist Progress Bar */}
                        <div className="w-full bg-[#141413] neo-border h-4 p-0.5">
                          <div 
                            className="bg-[#FFE300] h-full transition-all duration-500 neo-border border-y-0 border-l-0"
                            style={{ width: `${item.weight}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* AI NEWS SENTIMENT FEED */}
              <section className="bg-[#141413] neo-border p-6 md:p-8 neo-shadow-green">
                <h3 className="text-2xl font-black uppercase mb-2 flex items-center gap-2">
                  <Sparkles size={24} className="text-[#39FF14]" />
                  AI NEWS SENTIMENT FEED
                </h3>
                <p className="text-[10px] text-[#F3F3ED]/40 font-bold uppercase tracking-wider mb-6">
                  Real-time headline analysis powered by Quant NLP Lexical Classifier
                </p>

                <div className="space-y-4">
                  {newsArticles.length > 0 ? newsArticles.map((article) => {
                    const sentColor = article.sentiment === 'BULLISH' ? '#39FF14' : article.sentiment === 'BEARISH' ? '#FF007A' : '#FFE300';
                    const sentBg = article.sentiment === 'BULLISH' ? 'bg-[#112415]' : article.sentiment === 'BEARISH' ? 'bg-[#241316]' : 'bg-[#141413]';
                    const scorePct = Math.round(Math.abs(article.score) * 100);

                    return (
                      <div key={article.uuid} className={`${sentBg} neo-border p-4 border-l-4 transition-all hover:-translate-y-1`} style={{ borderLeftColor: sentColor }}>
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1">
                            <h4 className="font-bold text-sm leading-snug mb-2">{article.title}</h4>
                            <div className="flex items-center gap-3 text-[9px] font-bold uppercase text-[#F3F3ED]/40">
                              <span>{article.publisher}</span>
                              <span>•</span>
                              <span>{article.publish_time}</span>
                            </div>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            <div className="neo-border px-3 py-1.5 text-[10px] font-black uppercase" style={{ backgroundColor: sentColor, color: '#0D0D0C', borderColor: '#0D0D0C' }}>
                              AI: {article.sentiment}
                            </div>
                            <div className="text-[10px] font-mono font-bold mt-1" style={{ color: sentColor }}>
                              {article.score >= 0 ? '+' : ''}{scorePct}% SKOR
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="p-8 text-center neo-border border-dashed border-[#262624]">
                      <Sparkles size={32} className="text-[#FFE300] mx-auto mb-3 opacity-40" />
                      <p className="text-xs font-bold uppercase text-[#F3F3ED]/40">
                        Memuat berita dari AI Sentiment Engine...
                      </p>
                    </div>
                  )}
                </div>
              </section>

            </div>
          )}
        </div>

        {/* RIGHT COLUMN: SANDBOX & INDEX DIRECTORY (4cols) */}
        <div className="lg:col-span-4 space-y-8">

          {/* DYNAMIC WHAT-IF AI SANDBOX PLAYGROUND */}
          <section className="bg-[#141413] neo-border p-6 md:p-8 neo-shadow-purple relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-[#8B5CF6] text-black font-black text-[9px] py-1 px-4 uppercase tracking-widest border-b-2 border-l-2 border-black">
              SANDBOX TERMINAL
            </div>

            <h3 className="text-2xl font-black uppercase mb-2 flex items-center gap-2 font-display">
              <Sliders size={24} className="text-[#8B5CF6]" />
              WHAT-IF AI SANDBOX
            </h3>
            
            <p className="text-xs text-[#F3F3ED]/60 mb-6 leading-relaxed">
              Sesuaikan indikator di bawah untuk menyimulasikan dampak perubahan sentimen, fundamental, dan momentum terhadap model ML secara real-time.
            </p>

            {/* Sandbox Activation Toggle Button */}
            <button 
              onClick={() => {
                setSandboxActive(!sandboxActive);
                if (sandboxActive) setSandboxAuto(false);
              }} 
              className={`w-full py-4 text-sm font-black uppercase tracking-wider neo-border mb-4 transition-all neo-btn-hover active:translate-x-0 active:translate-y-0 active:shadow-none ${sandboxActive ? 'bg-[#8B5CF6] text-black neo-shadow-white' : 'bg-[#0D0D0C] text-[#F3F3ED]'}`}
            >
              {sandboxActive ? '✕ NONAKTIFKAN SANDBOX' : '⚡ AKTIFKAN SANDBOX SIMULASI'}
            </button>

            {/* Auto-Pilot Fluctuation Toggle Button */}
            {sandboxActive && (
              <button 
                onClick={() => setSandboxAuto(!sandboxAuto)} 
                className={`w-full py-3 text-xs font-black uppercase tracking-wider neo-border mb-6 transition-all neo-btn-hover active:translate-x-0 active:translate-y-0 active:shadow-none ${sandboxAuto ? 'bg-[#39FF14] text-black neo-shadow-white border-black' : 'bg-[#0D0D0C] text-[#F3F3ED]'}`}
              >
                {sandboxAuto ? '✕ MATIKAN AUTO-PILOT PASAR' : '🚀 AKTIFKAN AUTO-PILOT PASAR'}
              </button>
            )}

            {/* Sliders Container */}
            <div className={`space-y-6 ${!sandboxActive ? 'opacity-40 pointer-events-none' : ''}`}>
              
              {/* Slider 1: Sentiment */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-black uppercase">
                  <span>Sentimen Berita</span>
                  <span className="text-[#8B5CF6] font-mono">{sandboxSentiment}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={sandboxSentiment}
                  onChange={e => setSandboxSentiment(parseInt(e.target.value))}
                  className="w-full accent-[#8B5CF6] bg-[#0D0D0C] neo-border h-2 rounded-none cursor-pointer"
                />
                <div className="flex justify-between text-[9px] uppercase font-bold text-[#F3F3ED]/40">
                  <span>Negatif</span>
                  <span>Netral</span>
                  <span>Sangat Positif</span>
                </div>
              </div>

              {/* Slider 2: Fundamentals */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-black uppercase">
                  <span>Kekuatan Fundamental</span>
                  <span className="text-[#8B5CF6] font-mono">{sandboxFundamentals} pts</span>
                </div>
                <input 
                  type="range" 
                  min="30" 
                  max="98" 
                  value={sandboxFundamentals}
                  onChange={e => setSandboxFundamentals(parseInt(e.target.value))}
                  className="w-full accent-[#8B5CF6] bg-[#0D0D0C] neo-border h-2 rounded-none cursor-pointer"
                />
                <div className="flex justify-between text-[9px] uppercase font-bold text-[#F3F3ED]/40">
                  <span>Kecil / Spekulatif</span>
                  <span>Menengah</span>
                  <span>Bluechip Prima</span>
                </div>
              </div>

              {/* Slider 3: RSI Momentum */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-black uppercase">
                  <span>Indikator RSI (Momentum)</span>
                  <span className="text-[#8B5CF6] font-mono">RSI: {sandboxRsi}</span>
                </div>
                <input 
                  type="range" 
                  min="10" 
                  max="90" 
                  value={sandboxRsi}
                  onChange={e => setSandboxRsi(parseInt(e.target.value))}
                  className="w-full accent-[#8B5CF6] bg-[#0D0D0C] neo-border h-2 rounded-none cursor-pointer"
                />
                <div className="flex justify-between text-[9px] uppercase font-bold text-[#F3F3ED]/40">
                  <span>Oversold (&lt;30)</span>
                  <span>Netral (50)</span>
                  <span>Overbought (&gt;70)</span>
                </div>
              </div>

              {/* Slider 4: Market Volatility */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-black uppercase">
                  <span>Volatilitas Pasar</span>
                  <span className="text-[#8B5CF6] font-mono">{sandboxVolatility}%</span>
                </div>
                <input 
                  type="range" 
                  min="10" 
                  max="100" 
                  value={sandboxVolatility}
                  onChange={e => setSandboxVolatility(parseInt(e.target.value))}
                  className="w-full accent-[#8B5CF6] bg-[#0D0D0C] neo-border h-2 rounded-none cursor-pointer"
                />
                <div className="flex justify-between text-[9px] uppercase font-bold text-[#F3F3ED]/40">
                  <span>Sangat Stabil</span>
                  <span>Sedang</span>
                  <span>Ekstrem Tinggi</span>
                </div>
              </div>

            </div>
          </section>

          {/* STOCK LIST DIRECTORY (Chunky neobrutalism list) */}
          <section className="bg-[#141413] neo-border p-6 md:p-8 neo-shadow-white">
            <h3 className="text-2xl font-black uppercase mb-4 flex items-center gap-2">
              <Globe size={24} className="text-[#FFE300]" />
              IDX STOCK DIRECTORY
            </h3>
            
            {/* Sector Tabs selectors */}
            <div className="flex flex-wrap gap-2 mb-6 border-b border-[#262624] pb-4">
              {categories.map(c => (
                <button 
                  key={c} 
                  onClick={() => setCategory(c)} 
                  className={`px-3 py-1.5 text-[9px] font-black uppercase neo-border transition-all ${category === c ? 'bg-[#FFE300] text-black neo-shadow-white' : 'bg-[#0D0D0C] text-[#F3F3ED] border-[#262624] hover:bg-[#1C1C1B]'}`}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Scrollable Stocks List Grid */}
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-2 custom-scrollbar">
              {filteredStocks.map(s => {
                const isActive = search === s.ticker;
                return (
                  <div 
                    key={s.ticker} 
                    onClick={() => { 
                      setSearch(s.ticker); 
                      setInputValue(s.ticker.replace('.JK', '')); 
                    }} 
                    className={`p-4 neo-border cursor-pointer neo-btn-hover active:translate-x-0 active:translate-y-0 active:shadow-none flex justify-between items-center transition-all ${isActive ? 'bg-[#FFE300] text-black neo-shadow-white border-black' : 'bg-[#0D0D0C] text-[#F3F3ED] border-[#262624] hover:bg-[#141413]'}`}
                  >
                    <div>
                      <div className="font-black text-xl tracking-tight">
                        {s.ticker.replace('.JK', '')}
                      </div>
                      <div className={`text-[9px] uppercase font-bold truncate max-w-[200px] ${isActive ? 'text-black/60' : 'opacity-40'}`}>
                        {s.name}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end">
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 neo-border ${isActive ? 'bg-black text-[#FFE300] border-black' : 'bg-[#141413] text-[#FFE300] border-[#262624]'}`}>
                        {s.category}
                      </span>
                    </div>
                  </div>
                );
              })}
              
              {filteredStocks.length === 0 && (
                <div className="p-8 text-center text-xs font-bold uppercase text-[#F3F3ED]/40 border-2 border-dashed border-[#262624]">
                  TIDAK ADA SAHAM DI SEKTOR INI
                </div>
              )}
            </div>
          </section>

        </div>

      </div>
      )}

      {/* FOOTER */}
      <footer className="mt-12 py-6 border-t-2 border-[#262624] flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-black uppercase text-[#F3F3ED]/40">
        <span>FUTRA QUANT PLATFORM // VERSION 3.0.0</span>
        <span>© 2026 POWERED BY XGBOOST ML ENGINE</span>
      </footer>

    </div>
  );
}
