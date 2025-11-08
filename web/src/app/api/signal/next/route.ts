import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Store } from '@/lib/store';

const QuerySchema = z.object({
  symbol: z.string().min(3),
  timeframe: z.enum(['M1','M5','M15','M30','H1','H4','D1']),
});

function isAuthorized(req: NextRequest): boolean {
  const token = process.env.BRIDGE_TOKEN;
  if (!token) return true;
  return req.headers.get('x-bridge-token') === token;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    symbol: searchParams.get('symbol'),
    timeframe: searchParams.get('timeframe'),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { symbol, timeframe } = parsed.data;
  const signal = Store.getSignal(symbol, timeframe);
  if (!signal) return NextResponse.json({ signal: null });
  return NextResponse.json({ signal });
}
