"use client";

import useSWR from 'swr';
import { useEffect, useMemo, useState } from 'react';
import { SignalCard } from '@/components/SignalCard';
import { TradeSignal, ReportedOrder } from '@/lib/types';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export default function Page() {
  const [symbol, setSymbol] = useState('EURUSD');
  const [timeframe, setTimeframe] = useState<'M5'|'M15'|'M30'|'H1'>('M15');

  const { data: signalsData, mutate } = useSWR<{signals: TradeSignal[]}>('/api/_dashboard/signals', fetcher, { refreshInterval: 5000 });
  const { data: ordersData } = useSWR<{orders: ReportedOrder[]}>('/api/_dashboard/orders', fetcher, { refreshInterval: 5000 });

  const signals = useMemo(() => signalsData?.signals ?? [], [signalsData]);
  const orders = useMemo(() => ordersData?.orders ?? [], [ordersData]);

  async function triggerGenerate() {
    await fetch('/api/signal/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ symbol, timeframe }),
    });
    mutate();
  }

  useEffect(() => {
    // no-op
  }, []);

  return (
    <main className="space-y-8">
      <section className="rounded-lg bg-gray-900/40 border border-gray-800 p-4">
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div>
            <label className="block text-sm text-gray-400">Symbol</label>
            <input value={symbol} onChange={e => setSymbol(e.target.value.toUpperCase())} className="mt-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="block text-sm text-gray-400">Timeframe</label>
            <select value={timeframe} onChange={e => setTimeframe(e.target.value as any)} className="mt-1 bg-gray-800 border border-gray-700 rounded px-3 py-2">
              {['M5','M15','M30','H1'].map(tf => <option key={tf} value={tf}>{tf}</option>)}
            </select>
          </div>
          <button onClick={triggerGenerate} className="bg-emerald-600 hover:bg-emerald-500 transition text-white px-4 py-2 rounded md:ml-auto">Generate Signal</button>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Latest Signals</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {signals.length === 0 && (
            <div className="text-gray-400">No signals yet. Feed prices via the MT5 bridge, then click Generate Signal.</div>
          )}
          {signals.map(s => <SignalCard key={s.id} signal={s} />)}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Recent Orders (Reported by Bridge)</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-800">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-900/50 text-gray-400">
              <tr>
                <th className="text-left p-2">Time</th>
                <th className="text-left p-2">Ticket</th>
                <th className="text-left p-2">Symbol</th>
                <th className="text-left p-2">Side</th>
                <th className="text-right p-2">Volume</th>
                <th className="text-right p-2">Price</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.ticket} className="odd:bg-gray-900/30">
                  <td className="p-2">{new Date(o.time).toLocaleString()}</td>
                  <td className="p-2">{o.ticket}</td>
                  <td className="p-2">{o.symbol}</td>
                  <td className="p-2">{o.side}</td>
                  <td className="p-2 text-right">{o.volume}</td>
                  <td className="p-2 text-right">{o.price.toFixed(5)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
