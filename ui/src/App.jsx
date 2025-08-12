import React, { useEffect, useMemo, useState } from 'react'
const API = ''
const Badge = ({children}) => (<span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 border">{children}</span>)
export default function App(){
  const [health, setHealth] = useState(null)
  const [routes, setRoutes] = useState([])
  const [symbols, setSymbols] = useState({})
  const [risk, setRisk] = useState({})
  const [events, setEvents] = useState([])
  const [dryRun, setDryRun] = useState(true)
  const [simRunning, setSimRunning] = useState(false)
  const loadAll = async() => {
    const [h, cfg, ev] = await Promise.all([
      fetch(`${API}/health`).then(r=>r.json()).catch(()=>null),
      fetch(`${API}/config`).then(r=>r.json()).catch(()=>({routes:[], symbols:{}, risk:{}})),
      fetch(`${API}/events/recent?limit=50`).then(r=>r.json()).catch(()=>[]),
    ])
    setHealth(h); setRoutes(cfg.routes||[]); setSymbols(cfg.symbols||{}); setRisk(cfg.risk||{})
    setEvents(ev); setDryRun(cfg?.dry_run ?? true); setSimRunning(Boolean(cfg?.sim_running))
  }
  useEffect(()=>{ loadAll(); const id=setInterval(loadAll, 2000); return ()=>clearInterval(id) }, [])
  const addRoute = async() => {
    const master = prompt('Master (e.g., mt5:master-1)'); const slave = prompt('Slave (e.g., echo:local)')
    const ratio = parseFloat(prompt('Ratio (e.g., 1)')||'1'); if(!master||!slave) return
    const [mp, ma] = master.split(':'); const [sp, sa] = slave.split(':')
    const route = { master:{platform:mp, account_id:ma}, slaves:[{platform:sp, account_id:sa, ratio}] }
    await fetch(`${API}/routes`, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(route)})
    await loadAll()
  }
  const toggleDryRun = async() => { await fetch(`${API}/config/dry_run`, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ dry_run: !dryRun })}); setDryRun(!dryRun) }
  const startSim = async() => { await fetch(`${API}/sim/start`, {method:'POST'}); setSimRunning(True) }
  const stopSim  = async() => { await fetch(`${API}/sim/stop`,  {method:'POST'}); setSimRunning(False) }
  const pretty = useMemo(()=>JSON.stringify({symbols, risk}, null, 2), [symbols, risk])
  return (<div className="max-w-6xl mx-auto p-6 space-y-6">
    <header className="flex items-center justify-between">
      <h1 className="text-2xl font-semibold">Trade Copier (Test)</h1>
      <div className="flex items-center gap-2">
        <Badge>{health?.ok? 'Hub: OK' : 'Hub: down'}</Badge>
        <button onClick={toggleDryRun} className={`px-3 py-1 rounded border ${dryRun? 'bg-yellow-100' : 'bg-green-100'}`}>{dryRun? 'Dry-Run: ON' : 'Dry-Run: OFF'}</button>
        <button onClick={addRoute} className="px-3 py-1 rounded border bg-white hover:bg-gray-50">Add Route</button>
      </div>
    </header>
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="col-span-2 bg-white rounded-2xl shadow p-4">
        <h2 className="font-medium mb-2">Routes</h2>
        <div className="divide-y">
          {routes.length===0 && <div className="text-sm text-gray-500">No routes yet</div>}
          {routes.map((r,i)=> (<div key={i} className="py-2">
            <div className="text-sm">
              <span className="font-mono">{r.master.platform}:{r.master.account_id}</span>
              <span className="mx-2">→</span>
              {r.slaves.map((s,j)=> (<span key={j} className="mr-3 font-mono">{s.platform}:{s.account_id} (x{s.ratio})</span>))}
            </div>
          </div>))}
        </div>
      </div>
      <div className="bg-white rounded-2xl shadow p-4">
        <h2 className="font-medium mb-2">Simulator</h2>
        <p className="text-sm text-gray-600 mb-3">Generate fake master fills to test the pipeline.</p>
        <div className="flex gap-2">
          <button onClick={()=>fetch(`${API}/sim/start`, {method:'POST'})} className="px-3 py-1 rounded border bg-white hover:bg-gray-50">Start</button>
          <button onClick={()=>fetch(`${API}/sim/stop`,  {method:'POST'})} className="px-3 py-1 rounded border bg-white hover:bg-gray-50">Stop</button>
        </div>
      </div>
    </section>
    <section className="bg-white rounded-2xl shadow p-4">
      <h2 className="font-medium mb-2">Recent Events</h2>
      <div className="overflow-auto text-sm font-mono h-64 border rounded p-2 bg-gray-50">
        {events.map((e,i)=> <div key={i}>{JSON.stringify(e)}</div>)}
      </div>
    </section>
    <section className="bg-white rounded-2xl shadow p-4">
      <h2 className="font-medium mb-2">Symbols & Risk (read-only)</h2>
      <pre className="text-xs">{pretty}</pre>
    </section>
  </div>)
}
