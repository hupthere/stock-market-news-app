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

export default function Home() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');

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

  return (
    <main className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-medium">Market signal analyzer</h1>
          <p className="text-sm text-gray-500">Live news · Updated: {lastUpdated}</p>
        </div>
        <button onClick={fetchNews} className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading live news...</p>
      ) : (
        <div className="flex flex-col gap-4">
          {news.map((item) => (
            <div key={item.id} className="border rounded-xl p-4 hover:border-blue-300 cursor-pointer transition-colors">
              <div className="flex items-start justify-between gap-4 mb-2">
                <h2 className="text-sm font-medium leading-snug flex-1">{item.headline}</h2>
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded whitespace-nowrap">{item.source}</span>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed mb-3">{item.summary}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">{new Date(item.datetime * 1000).toLocaleString()}</span>
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline">Read full article →</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}