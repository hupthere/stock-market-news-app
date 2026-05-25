'use client';
import { useEffect, useState } from 'react';

interface NewsItem {
  id: number;
  headline: string;
  summary: string;
  source: string;
  url: string;
  datetime: number;
  category: string;
  image: string;
  related?: string;
}

interface GateResult {
  gate: number;
  name: string;
  status: 'pass' | 'fail' | 'warn';
  detail: string;
}

interface PipelineAnalysis {
  sentiment: 'bullish' | 'bearish' | 'neutral';
  impactScore: number;
  signal: 'BUY' | 'SELL' | 'WAIT' | 'BLOCK';
  sector: string;
  sectorETF: string;
  gates: GateResult[];
  positionSize: string;
  stopLoss: string;
  target1: string;
  target2: string;
  oneLiner: string;
}

function getMockAnalysis(item: NewsItem): PipelineAnalysis {
  const h = item.headline.toLowerCase();
  const isBullish = h.includes('beat') || h.includes('surge') || h.includes('jump') || h.includes('rise') || h.includes('gain');
  const isBearish = h.includes('miss') || h.includes('fall') || h.includes('drop') || h.includes('cut') || h.includes('loss');
  const sentiment = isBullish ? 'bullish' : isBearish ? 'bearish' : 'neutral';
  const impactScore = Math.floor(Math.random() * 40) + 50;

  const now = new Date();
  const totalMins = now.getHours() * 60 + now.getMinutes();
  const isPeak = totalMins >= 585 && totalMins <= 690;
  const isFreeze = totalMins > 690 && totalMins < 870;
  const timeStatus: 'pass' | 'fail' | 'warn' = isPeak ? 'pass' : isFreeze ? 'fail' : 'warn';
  const timeDetail = isPeak
    ? 'Peak execution window (9:45–11:30 EST)'
    : isFreeze
    ? 'Freeze period (11:30–2:30 EST) — no entries'
    : 'Outside peak window — limited execution';

  const gates: GateResult[] = [
    {
      gate: 1, name: 'Sentiment & sector check',
      status: sentiment === 'bullish' ? 'pass' : sentiment === 'bearish' ? 'fail' : 'warn',
      detail: sentiment === 'bullish' ? 'Bullish tone — sector ETF alignment pending live data'
        : sentiment === 'bearish' ? 'Bearish tone — sector ETF likely rejecting'
        : 'Neutral — no directional edge',
    },
    { gate: 2, name: 'Macro trend filter', status: 'warn', detail: 'Live price data needed — 50MA / 200MA check requires Yahoo Finance' },
    { gate: 3, name: 'Time-of-day execution', status: timeStatus, detail: timeDetail },
    { gate: 4, name: 'Price reaction validation', status: 'warn', detail: 'Wait 5–15 min after news drop to confirm price action agrees with sentiment' },
    { gate: 5, name: 'Dynamic risk sizing', status: 'warn', detail: 'VIX and SPY 200MA data needed — using base sizing for now' },
    {
      gate: 6, name: 'Order execution',
      status: timeStatus === 'pass' && sentiment !== 'neutral' ? 'pass' : 'fail',
      detail: timeStatus === 'pass' && sentiment !== 'neutral'
        ? 'Set hard stop on entry. Scale 50% at Target 1, run remainder to Target 2'
        : 'Gates not cleared — do not execute',
    },
  ];

  const anyFail = gates.some(g => g.status === 'fail');
  const passCount = gates.filter(g => g.status === 'pass').length;
  const signal: 'BUY' | 'SELL' | 'WAIT' | 'BLOCK' =
    anyFail ? 'BLOCK' :
    passCount >= 4 && sentiment === 'bullish' ? 'BUY' :
    passCount >= 4 && sentiment === 'bearish' ? 'SELL' : 'WAIT';

  return {
    sentiment, impactScore, signal,
    sector: 'Technology', sectorETF: 'XLK',
    gates,
    positionSize: '2–3% of portfolio (VIX data pending)',
    stopLoss: 'Set immediately on entry — hard stop, no exceptions',
    target1: 'Scale out 50% at first resistance level',
    target2: 'Let remainder run to next major level',
    oneLiner: sentiment === 'bullish'
      ? 'Positive catalyst — wait for price confirmation before entry.'
      : sentiment === 'bearish'
      ? 'Negative catalyst — monitor for breakdown confirmation.'
      : 'Neutral news — no trade setup, stay on sidelines.',
  };
}

const SIGNAL = {
  BUY:   { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/40' },
  SELL:  { bg: 'bg-red-500/20',     text: 'text-red-400',     border: 'border-red-500/40' },
  WAIT:  { bg: 'bg-amber-500/20',   text: 'text-amber-400',   border: 'border-amber-500/40' },
  BLOCK: { bg: 'bg-slate-700/40',   text: 'text-slate-400',   border: 'border-slate-600/40' },
};

const SENTIMENT = {
  bullish: { text: 'text-emerald-400', label: '▲ Bullish' },
  bearish: { text: 'text-red-400',     label: '▼ Bearish' },
  neutral: { text: 'text-slate-400',   label: '— Neutral' },
};

const GATE_STYLE = {
  pass: { icon: '✓', bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', label: 'PASS' },
  fail: { icon: '✕', bg: 'bg-red-500/10',     text: 'text-red-400',     border: 'border-red-500/20',     label: 'FAIL' },
  warn: { icon: '◐', bg: 'bg-amber-500/10',   text: 'text-amber-400',   border: 'border-amber-500/20',   label: 'WARN' },
};

function getTickers(related?: string): string[] {
  if (!related) return [];
  return related.split(',').map(t => t.trim()).filter(Boolean).slice(0, 5);
}

function ImpactBar({ score }: { score: number }) {
  const color = score >= 80 ? 'bg-red-500' : score >= 60 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs text-slate-400 tabular-nums w-6 text-right">{score}</span>
    </div>
  );
}

export default function Home() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');
  const [selected, setSelected] = useState<NewsItem | null>(null);
  const [analysis, setAnalysis] = useState<PipelineAnalysis | null>(null);

  const fetchNews = async () => {
    try {
      const res = await fetch('/api/news');
      const data = await res.json();
      setNews(data.slice(0, 20));
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
    const interval = setInterval(fetchNews, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleSelect = (item: NewsItem) => {
    setSelected(item);
    setAnalysis(getMockAnalysis(item));
  };

  return (
    <main className="min-h-screen bg-gray-950 text-white">

      {/* Top bar */}
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-white">Market Signal Analyzer</h1>
          <p className="text-xs text-gray-500">TheStockGuy 6-gate pipeline · Live news · {lastUpdated ? `Updated ${lastUpdated}` : 'Loading...'}</p>
        </div>
        <button onClick={fetchNews} className="px-3 py-1.5 border border-gray-700 rounded-lg text-xs text-gray-300 hover:bg-gray-800 transition-colors">
          Refresh
        </button>
      </header>

      <div className="flex h-[calc(100vh-53px)]">

        {/* LEFT: News feed */}
        <div className="w-full lg:w-[420px] xl:w-[460px] flex-shrink-0 border-r border-gray-800 bg-gray-900 overflow-y-auto">
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading live news...</div>
          ) : (
            <div className="divide-y divide-gray-800">
              {news.map((item) => {
                const mock = getMockAnalysis(item);
                const s = SIGNAL[mock.signal];
                const sent = SENTIMENT[mock.sentiment];
                const tickers = getTickers(item.related);
                const isSelected = selected?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    className={`p-4 cursor-pointer transition-colors hover:bg-gray-800/60 ${isSelected ? 'bg-gray-800 border-l-2 border-l-blue-500' : ''}`}
                  >
                    {/* Signal badge + headline */}
                    <div className="flex items-start justify-between gap-3 mb-1.5">
                      <h2 className="text-sm font-medium leading-snug flex-1 text-gray-100">{item.headline}</h2>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border flex-shrink-0 ${s.bg} ${s.text} ${s.border}`}>
                        {mock.signal}
                      </span>
                    </div>

                    {/* Source + time + sentiment */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-gray-500">{item.source} · {new Date(item.datetime * 1000).toLocaleTimeString()}</span>
                      <span className={`text-[10px] font-medium ${sent.text}`}>{sent.label}</span>
                    </div>

                    {/* Ticker badges */}
                    {tickers.length > 0 && (
                      <div className="flex gap-1 flex-wrap mb-2">
                        {tickers.map(ticker => (
                          <span key={ticker} className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/25">
                            ${ticker}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Impact bar */}
                    <ImpactBar score={mock.impactScore} />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Pipeline analysis */}
        <div className="flex-1 overflow-y-auto bg-gray-950">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center mb-4 text-xl">⚡</div>
              <p className="text-sm font-medium text-gray-300 mb-1">Select a news article</p>
              <p className="text-xs text-gray-600 max-w-xs">Click any article on the left to run it through TheStockGuy's 6-gate signal pipeline</p>
            </div>
          ) : analysis && (
            <div className="p-6 max-w-2xl">

              {/* Article header */}
              <div className="mb-6">
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex-1">
                    <h2 className="text-base font-semibold leading-snug mb-1 text-white">{selected.headline}</h2>
                    <p className="text-xs text-gray-500">{selected.source} · {new Date(selected.datetime * 1000).toLocaleString()}</p>
                  </div>
                  <div className={`flex-shrink-0 px-4 py-2 rounded-xl border text-center ${SIGNAL[analysis.signal].bg} ${SIGNAL[analysis.signal].border}`}>
                    <div className={`text-xl font-bold ${SIGNAL[analysis.signal].text}`}>{analysis.signal}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5">signal</div>
                  </div>
                </div>

                {/* Tickers on detail panel */}
                {getTickers(selected.related).length > 0 && (
                  <div className="flex gap-1.5 flex-wrap mb-3">
                    {getTickers(selected.related).map(ticker => (
                      <span key={ticker} className="text-xs font-bold px-2 py-1 rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/25">
                        ${ticker}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-sm text-gray-400 leading-relaxed italic">"{analysis.oneLiner}"</p>
              </div>

              {/* Key metrics */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-3">
                  <div className="text-xs text-gray-500 mb-1">Sentiment</div>
                  <div className={`text-sm font-semibold ${SENTIMENT[analysis.sentiment].text}`}>{SENTIMENT[analysis.sentiment].label}</div>
                </div>
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-3">
                  <div className="text-xs text-gray-500 mb-1">Impact score</div>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-lg font-bold ${analysis.impactScore >= 80 ? 'text-red-400' : analysis.impactScore >= 60 ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {analysis.impactScore}
                    </span>
                    <span className="text-xs text-gray-600">/100</span>
                  </div>
                  {analysis.impactScore >= 80 && <div className="text-[10px] text-red-400 mt-0.5">⚠ High impact</div>}
                </div>
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-3">
                  <div className="text-xs text-gray-500 mb-1">Sector ETF</div>
                  <div className="text-sm font-semibold text-white">{analysis.sectorETF}</div>
                  <div className="text-xs text-gray-500">{analysis.sector}</div>
                </div>
              </div>

              {/* 6 Gates */}
              <div className="mb-6">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">6-Gate Pipeline</h3>
                <div className="flex flex-col gap-2">
                  {analysis.gates.map((gate) => {
                    const gs = GATE_STYLE[gate.status];
                    return (
                      <div key={gate.gate} className={`rounded-xl border p-3 ${gs.bg} ${gs.border}`}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold ${gs.text}`}>{gs.icon}</span>
                            <span className="text-xs font-semibold text-gray-300">Gate {gate.gate} — {gate.name}</span>
                          </div>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${gs.text}`}>{gs.label}</span>
                        </div>
                        <p className="text-xs text-gray-500 pl-5">{gate.detail}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Position & Risk */}
              <div className="bg-gray-900 rounded-xl border border-gray-800 p-4 mb-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Position & Risk</h3>
                <div className="flex flex-col gap-2.5">
                  {[
                    { label: 'Position size', value: analysis.positionSize },
                    { label: 'Stop loss',      value: analysis.stopLoss },
                    { label: 'Target 1',       value: analysis.target1 },
                    { label: 'Target 2',       value: analysis.target2 },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between gap-4">
                      <span className="text-xs text-gray-500 flex-shrink-0">{label}</span>
                      <span className="text-xs text-gray-300 text-right">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mock disclaimer */}
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 mb-4">
                <p className="text-[10px] text-amber-400 leading-relaxed">
                  <span className="font-semibold">Mock analysis</span> — Gates 2, 4 & 5 need live price data. Wire in Claude AI + Yahoo Finance to get real signals.
                </p>
              </div>

              <a href={selected.url} target="_blank" rel="noopener noreferrer" className="block text-center text-xs text-blue-400 hover:underline">
                Read full article →
              </a>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
