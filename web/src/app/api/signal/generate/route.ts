import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Store } from '@/lib/store';
import { generateSignal } from '@/lib/strategy';

const BodySchema = z.object({
  symbol: z.string().min(3),
  timeframe: z.enum(['M1','M5','M15','M30','H1','H4','D1']),
});

function isAuthorized(req: NextRequest): boolean {
  const token = process.env.BRIDGE_TOKEN;
  if (!token) return true;
  return req.headers.get('x-bridge-token') === token;
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const json = await req.json();
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { symbol, timeframe } = parsed.data;
  const candles = Store.getPrices(symbol, timeframe);
  const signal = generateSignal(symbol, timeframe, candles);
  Store.saveSignal(signal);
  return NextResponse.json(signal);
}
