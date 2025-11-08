import os
import time
import json
import requests
from typing import List

# pip install MetaTrader5 requests
try:
    import MetaTrader5 as mt5
except Exception as e:
    print("MetaTrader5 library not available. Install with: pip install MetaTrader5")
    raise

BASE_URL = os.environ.get("BOT_BASE_URL", "http://localhost:3000")
BRIDGE_TOKEN = os.environ.get("BRIDGE_TOKEN")
SYMBOLS = os.environ.get("SYMBOLS", "EURUSD,GBPUSD").split(",")
TIMEFRAME = os.environ.get("TIMEFRAME", "M15")  # M5, M15, M30, H1
VOLUME = float(os.environ.get("VOLUME", "0.1"))
MAGIC = int(os.environ.get("MAGIC", "20251108"))
SLEEP_SECONDS = int(os.environ.get("SLEEP", "60"))

TF_MAP = {
    "M1": mt5.TIMEFRAME_M1,
    "M5": mt5.TIMEFRAME_M5,
    "M15": mt5.TIMEFRAME_M15,
    "M30": mt5.TIMEFRAME_M30,
    "H1": mt5.TIMEFRAME_H1,
    "H4": mt5.TIMEFRAME_H4,
    "D1": mt5.TIMEFRAME_D1,
}

headers = {"Content-Type": "application/json"}
if BRIDGE_TOKEN:
    headers["x-bridge-token"] = BRIDGE_TOKEN


def post_json(path: str, payload: dict):
    url = f"{BASE_URL}{path}"
    r = requests.post(url, headers=headers, data=json.dumps(payload), timeout=15)
    r.raise_for_status()
    return r.json()


def get_json(path: str, params: dict):
    url = f"{BASE_URL}{path}"
    r = requests.get(url, headers=headers, params=params, timeout=15)
    r.raise_for_status()
    return r.json()


def fetch_candles(symbol: str, timeframe: str, count: int = 200):
    tf = TF_MAP[timeframe]
    rates = mt5.copy_rates_from_pos(symbol, tf, 0, count)
    candles = []
    for r in rates:
        candles.append({
            "time": int(r['time'] * 1000),
            "open": float(r['open']),
            "high": float(r['high']),
            "low": float(r['low']),
            "close": float(r['close']),
            "volume": float(r['tick_volume']),
        })
    return candles


def place_order(symbol: str, side: str, volume: float, sl: float = None, tp: float = None):
    price = mt5.symbol_info_tick(symbol).ask if side == 'BUY' else mt5.symbol_info_tick(symbol).bid
    order_type = mt5.ORDER_TYPE_BUY if side == 'BUY' else mt5.ORDER_TYPE_SELL
    request = {
        "action": mt5.TRADE_ACTION_DEAL,
        "symbol": symbol,
        "volume": volume,
        "type": order_type,
        "price": price,
        "deviation": 20,
        "magic": MAGIC,
        "comment": "ai-bot",
        "type_filling": mt5.ORDER_FILLING_FOK,
    }
    if sl:
        request["sl"] = sl
    if tp:
        request["tp"] = tp
    result = mt5.order_send(request)
    if result is None or result.retcode != mt5.TRADE_RETCODE_DONE:
        raise RuntimeError(f"Order failed: {result}")
    return {
        "ticket": str(result.order),
        "price": float(result.price),
    }


def main_loop():
    if not mt5.initialize():
        raise RuntimeError("MT5 initialize() failed")
    print("MT5 initialized")

    try:
        while True:
            for symbol in SYMBOLS:
                candles = fetch_candles(symbol, TIMEFRAME)
                # send prices
                post_json("/api/price", {
                    "symbol": symbol,
                    "timeframe": TIMEFRAME,
                    "candles": candles,
                })
                # request signal
                signal = post_json("/api/signal/generate", {
                    "symbol": symbol,
                    "timeframe": TIMEFRAME,
                })
                side = signal.get("side")
                entry = signal.get("entry")
                sl = signal.get("stopLoss")
                tp = signal.get("takeProfit")
                if side in ("BUY", "SELL"):
                    try:
                        res = place_order(symbol, side, VOLUME, sl, tp)
                        post_json("/api/orders/report", {
                            "symbol": symbol,
                            "ticket": res["ticket"],
                            "side": side,
                            "volume": VOLUME,
                            "price": res["price"],
                            "stopLoss": sl,
                            "takeProfit": tp,
                            "time": int(time.time() * 1000),
                        })
                        print(f"Executed {side} {symbol} @ {res['price']}")
                    except Exception as e:
                        print(f"Execution failed for {symbol}: {e}")
                else:
                    print(f"No trade for {symbol}")
            time.sleep(SLEEP_SECONDS)
    finally:
        mt5.shutdown()


if __name__ == "__main__":
    main_loop()
