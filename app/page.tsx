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
}

interface GateResult {
  gate: number;
  name: string;
  status: 'pass' | 'fail' | 'warn' | 'pending';
  detail: string;
}

interface PipelineAnalysis {
  sentiment: 'bullish' | 'bearish' | 'neutral';
  impactScore: number;
  signal: 'BUY' | 'SELL' | 'WAIT' | 'BLOCK';
  sector: string;
  sectorETF: string;
  ticker: string;
  gates: GateResult[];
  positionSize: string;
  stopLoss: string;
  target1: string;
  target2: string;
  oneLiner: string;
}

// Mock analysis — will be replaced with Claude API response
function getMockAnalysis(item: NewsItem): PipelineAnalysis {
  const headlines = item.headline.toLowerCase();
  const isBullish = headlines.includes('beat') || headlines.includes('surge') || headlines.includes('jump') || headlines.includes('rise') || headlines.includes('gain');
  const isBearish = headlines.includes('miss') || headlines.includes('fall') || headlines.includes('drop') || headlines.includes('cut') || headlines.includes('loss');
  const sentiment = isBullish ? 'bullish' : isBearish ? 'bearish' : 'neutral';
  const impactScore = Math.floor(Math.random() * 40) + 50;

  const now = new Date();
  const hour = now.getHours();
  const min = now.getMinutes();
  const totalMins = hour * 60 + min;
  const isPeakWindow = totalMins >= 585 && totalMins <= 690; // 9:45–11:30 EST
  const isFreeze = totalMins > 690 && totalMins < 870;      // 11:30–2:30 EST

  const timeStatus: 'pass' | 'fail' | 'warn' = isPeakWindow ? 'pass' : isFreeze ? 'fail' : 'warn';
  const timeDetail = isPeakWindow
    ? 'Peak execution window (9:45–11:30 EST)'
    : isFreeze
    ? 'Freeze period (11:30–2:30 EST) — no entries'
    : 'Outside peak window — limited execution';

  const gates: GateResult[] = [
    {
      gate: 1,
      name: 'Sentiment & sector check',
      status: sentiment === 'bullish' ? 'pass' : sentiment === 'bearish' ? 'fail' : 'warn',
      detail: sentiment === 'bullish' ? 'Bullish tone confirmed — sector ETF alignment pending live data' : sentiment === 'bearish' ? 'Bearish tone detected — sector ETF likely rejecting' : 'Neutral — no clear directional edge',
    },
    {
      gate: 2,
      name: 'Macro trend filter',
      status: 'warn',
      detail: 'Live price data needed — 50MA / 200MA check requires Yahoo Finance integration',
    },
    {
      gate: 3,
      name: 'Time-of-day execution',
      status: timeStatus,
      detail: timeDetail,
    },
    {
      gate: 4,
      name: 'Price reaction validation',
      status: 'warn',
      detail: 'Wait 5–15 min after news drop to confirm price action agrees with sentiment',
    },
    {
      gate: 5,
      name: 'Dynamic risk sizing',
      status: 'warn',
      detail: 'VIX and SPY 200MA data needed for final position size — using base sizing for now',
    },
    {
      gate: 6,
      name: 'Order execution',
      status: timeStatus === 'pass' && sentiment !== 'neutral' ? 'pass' : 'fail',
      detail: timeStatus === 'pass' && sentiment !== 'neutral'
        ? 'Set hard stop on entry. Scale 50% out at Target 1, run remainder to Target 2'
        : 'Gates not cleared — do not execute',
    },
  ];

  const allPass = gates.filter(g => g.status === 'pass').length;
  const anyFail = gates.some(g => g.status === 'fail');
  const signal: 'BUY' | 'SELL' | 'WAIT' | 'BLOCK' =
    anyFail ? 'BLOCK' :
    allPass >= 4 && sentiment === 'bullish' ? 'BUY' :
    allPass >= 4 && sentiment === 'bearish' ? 'SELL' : 'WAIT';

  return {
    sentiment,
    impactScore,
    signal,
    sector: 'Technology',
    sectorETF: 'XLK',
    ticker: 'SPY',
    gates,
    positionSize: '2–3% of portfolio (base sizing — VIX data pending)',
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

const SIGNAL_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  BUY:   { bg: 'bg-emerald-50',  text: 'text-emerald-700', border: 'border-emerald-200' },
  SELL:  { bg: 'bg-red-50',      text: 'text-red-700',     border: 'border-red-200' },
  WAIT:  { bg: 'bg-amber-50',    text: 'text-amber-700',   border: 'border-amber-200' },
  BLOCK: { bg: 'bg-gray-100',    text: 'text-gray-500',    border: 'border-gray-200' },
};

const SENTIMENT_STYLES = {
  bullish: { dot: 'bg-emerald-400', text: 'text-emerald-600', label: '▲ Bullish' },
  bearish: { dot: 'bg-red-400',     text: 'text-red-600',     label: '▼ Bearish' },
  neutral: { dot: 'bg-gray-300',    text: 'text-gray-500',    label: '— Neutral' },
};

const GATE_STATUS_STYLES = {
  pass:    { icon: '✓', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100', label: 'PASS' },
  fail:    { icon: '✕', bg: 'bg-red-50',     text: 'text-red-700',     border: 'border-red-100',     label: 'FAIL' },
  warn:    { icon: '◐', bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-100',   label: 'WARN' },
  pending: { icon: '○', bg: 'bg-gray-50',    text: 'text-gray-400',    border: 'border-gray-100',    label: 'PEND' },
};

function ImpactBar({ score }: { score: number }) {
  const color = score >= 80 ? 'bg-red-500' : score >= 60 ? 'bg-amber-400' : 'bg-emerald-400';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-medium tabular-nums w-6 text-right">{score}</span>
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

  const signalStyle = analysis ? SIGNAL_STYLES[analysis.signal] : null;
  const sentimentStyle = analysis ? SENTIMENT_STYLES[analysis.sentiment] : null;

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-base font-semibold tracking-tight">Market Signal Analyzer</h1>
          <p className="text-xs text-gray-400">TheStockGuy 6-gate pipeline · Live news · {lastUpdated ? `Updated ${lastUpdated}` : 'Loading...'}</p>
        </div>
        <button
          onClick={fetchNews}
          className="px-3 py-1.5 border rounded-lg text-xs hover:bg-gray-50 transition-colors"
        >
          Refresh
        </button>
      </header>

      <div className="flex h-[calc(100vh-53px)]">
        {/* LEFT: News feed */}
        <div className="w-full lg:w-[420px] xl:w-[460px] flex-shrink-0 border-r bg-white overflow-y-auto">
          {loading ? (
            <div className="p-6 text-sm text-gray-400">Loading live news...</div>
          ) : (
            <div className="divide-y">
              {news.map((item) => {
                const isSelected = selected?.id === item.id;
                const mock = getMockAnalysis(item);
                const ss = SIGNAL_STYLES[mock.signal];
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    className={`p-4 cursor-pointer transition-colors hover:bg-gray-50 ${isSelected ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-1.5">
                      <h2 className="text-sm font-medium leading-snug flex-1">{item.headline}</h2>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border flex-shrink-0 ${ss.bg} ${ss.text} ${ss.border}`}>
                        {mock.signal}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-gray-400">{item.source} · {new Date(item.datetime * 1000).toLocaleTimeString()}</span>
                      <span className={`text-[10px] font-medium ${SENTIMENT_STYLES[mock.sentiment].text}`}>
                        {SENTIMENT_STYLES[mock.sentiment].label}
                      </span>
                    </div>
                    <ImpactBar score={mock.impactScore} />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Pipeline analysis */}
        <div className="flex-1 overflow-y-auto">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-4 text-xl">⚡</div>
              <p className="text-sm font-medium text-gray-700 mb-1">Select a news article</p>
              <p className="text-xs text-gray-400 max-w-xs">Click any article on the left to run it through TheStockGuy's 6-gate signal pipeline</p>
            </div>
          ) : analysis ? (
            <div className="p-6 max-w-2xl">
              {/* Article header */}
              <div className="mb-6">
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex-1">
                    <h2 className="text-base font-semibold leading-snug mb-1">{selected.headline}</h2>
                    <p className="text-xs text-gray-400">{selected.source} · {new Date(selected.datetime * 1000).toLocaleString()}</p>
                  </div>
                  {signalStyle && (
                    <div className={`flex-shrink-0 px-4 py-2 rounded-xl border-2 text-center ${signalStyle.bg} ${signalStyle.border}`}>
                      <div className={`text-xl font-bold ${signalStyle.text}`}>{analysis.signal}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">signal</div>
                    </div>
                  )}
                </div>
                <p className="text-sm text-gray-500 leading-relaxed italic">"{analysis.oneLiner}"</p>
              </div>

              {/* Key metrics row */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                <div className="bg-white rounded-xl border p-3">
                  <div className="text-xs text-gray-400 mb-1">Sentiment</div>
                  {sentimentStyle && (
                    <div className={`text-sm font-semibold ${sentimentStyle.text}`}>{sentimentStyle.label}</div>
                  )}
                </div>
                <div className="bg-white rounded-xl border p-3">
                  <div className="text-xs text-gray-400 mb-1">Impact score</div>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-lg font-bold ${analysis.impactScore >= 80 ? 'text-red-600' : analysis.impactScore >= 60 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {analysis.impactScore}
                    </span>
                    <span className="text-xs text-gray-400">/100</span>
                  </div>
                  {analysis.impactScore >= 80 && (
                    <div className="text-[10px] text-red-500 font-medium mt-0.5">⚠ High impact</div>
                  )}
                </div>
                <div className="bg-white rounded-xl border p-3">
                  <div className="text-xs text-gray-400 mb-1">Sector ETF</div>
                  <div className="text-sm font-semibold">{analysis.sectorETF}</div>
                  <div className="text-xs text-gray-400">{analysis.sector}</div>
                </div>
              </div>

              {/* 6 Gates */}
              <div className="mb-6">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">6-Gate Pipeline</h3>
                <div className="flex flex-col gap-2">
                  {analysis.gates.map((gate) => {
                    const s = GATE_STATUS_STYLES[gate.status];
                    return (
                      <div key={gate.gate} className={`rounded-xl border p-3 ${s.bg} ${s.border}`}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold w-4 ${s.text}`}>{s.icon}</span>
                            <span className="text-xs font-semibold text-gray-700">
                              Gate {gate.gate} — {gate.name}
                            </span>
                          </div>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${s.bg} ${s.text}`}>
                            {s.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 pl-6">{gate.detail}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Position sizing */}
              <div className="bg-white rounded-xl border p-4 mb-4">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Position & Risk</h3>
                <div className="flex flex-col gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400 text-xs">Position size</span>
                    <span className="text-xs font-medium text-right max-w-[60%]">{analysis.positionSize}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 text-xs">Stop loss</span>
                    <span className="text-xs font-medium text-right max-w-[60%]">{analysis.stopLoss}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 text-xs">Target 1</span>
                    <span className="text-xs font-medium text-right max-w-[60%]">{analysis.target1}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 text-xs">Target 2</span>
                    <span className="text-xs font-medium text-right max-w-[60%]">{analysis.target2}</span>
                  </div>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                <p className="text-[10px] text-amber-700 leading-relaxed">
                  <span className="font-semibold">Mock analysis</span> — Gates 2, 4, and 5 require live price data (Yahoo Finance) and Claude AI scoring. Wire in the API to get real signals.
                </p>
              </div>

              <a
                href={selected.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 block text-center text-xs text-blue-500 hover:underline"
              >
                Read full article →
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
