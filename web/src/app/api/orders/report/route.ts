import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Store } from '@/lib/store';

const BodySchema = z.object({
  symbol: z.string().min(3),
  ticket: z.string().min(1),
  side: z.enum(['BUY','SELL']),
  volume: z.number().positive(),
  price: z.number().positive(),
  stopLoss: z.number().optional(),
  takeProfit: z.number().optional(),
  time: z.number(),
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
  Store.addOrder(parsed.data);
  return NextResponse.json({ ok: true });
}
