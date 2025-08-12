import os, json, threading, time, random, uuid
from typing import Dict, Any
from fastapi import FastAPI, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"], allow_credentials=True)

STATE = {"routes": [], "symbols": {"EURUSD": {}, "XAUUSD": {}}, "risk": {"max_slippage_pips": 2, "max_daily_loss_pct": 3}, "dry_run": True, "sim_running": False, "events": []}
def add_event(ev: Dict[str, Any]): 
    STATE["events"].append(ev); 
    if len(STATE["events"])>200: STATE["events"]=STATE["events"][-200:]

@app.get('/health')        def health(): return {"ok": True}
@app.get('/config')        def get_config(): return {"routes": STATE["routes"], "symbols": STATE["symbols"], "risk": STATE["risk"], "dry_run": STATE["dry_run"], "sim_running": STATE["sim_running"]}
@app.post('/routes')       def add_route(route: Dict[str, Any] = Body(...)): STATE["routes"].append(route); return {"ok": True}
@app.post('/config/dry_run')def set_dry_run(body: Dict[str, Any] = Body(...)): STATE["dry_run"] = bool(body.get("dry_run", True)); return {"ok": True, "dry_run": STATE["dry_run"]}
@app.get('/events/recent') def events_recent(limit: int = 50): return STATE["events"][-limit:]
@app.post('/sim/start')    def sim_start(): STATE["sim_running"] = True; return {"ok": True}
@app.post('/sim/stop')     def sim_stop(): STATE["sim_running"] = False; return {"ok": True}

def simulator_loop():
    syms = ["EURUSD","XAUUSD","GBPUSD"]
    while True:
        if STATE["sim_running"]:
            ev={"event_id":str(uuid.uuid4()),"ts":time.time(),"source":{"platform":"mt5","account_id":"master-1"},"type":"ORDER_FILL","symbol":random.choice(syms),"side":random.choice(["BUY","SELL"]),"qty":round(random.uniform(0.01,0.10),2),"price":1.23456,"sl":None,"tp":None,"meta":{"sim":True}}
            add_event(ev)
        time.sleep(1)

STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
if os.path.isdir(STATIC_DIR):
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")

import threading as _t; _t.Thread(target=simulator_loop, daemon=True).start()
