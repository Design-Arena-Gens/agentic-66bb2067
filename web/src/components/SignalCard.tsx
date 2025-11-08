import { TradeSignal } from '@/lib/types';

export function SignalCard({ signal }: { signal: TradeSignal }) {
  return (
    <div className="rounded-lg bg-gray-900/50 border border-gray-800 p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-gray-400">{signal.symbol} ? {signal.timeframe}</div>
          <div className="text-lg font-semibold mt-1">{signal.side}</div>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-400">Conf.</div>
          <div className="text-lg font-semibold">{Math.round(signal.confidence * 100)}%</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 mt-4 text-sm text-gray-300">
        <div>
          <div className="text-gray-500">Entry</div>
          <div>{signal.entry.toFixed(5)}</div>
        </div>
        <div>
          <div className="text-gray-500">SL</div>
          <div>{signal.stopLoss ? signal.stopLoss.toFixed(5) : '-'}</div>
        </div>
        <div>
          <div className="text-gray-500">TP</div>
          <div>{signal.takeProfit ? signal.takeProfit.toFixed(5) : '-'}</div>
        </div>
      </div>
      {signal.rationale && (
        <div className="text-xs text-gray-400 mt-3">{signal.rationale}</div>
      )}
    </div>
  );
}
