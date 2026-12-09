import React, { useState } from 'react';
import {
  Anchor,
  CheckCircle2,
  Cpu,
  Plus,
  Ship,
  Sparkles,
  Truck,
  UserCheck,
} from 'lucide-react';

export default function ShipDockAllocationView({ data, onRegisterShip, onAllocateBundle, initialTab = 'ships' }) {
  const [selectedShipId, setSelectedShipId] = useState(
    data?.ships.find((s) => s.status === 'Incoming')?.id || data?.ships[0]?.id || 'SH-102'
  );
  const [form, setForm] = useState({
    name: '',
    eta: 'Today 19:15',
    cargo_quantity: 340,
    cargo_type: 'Standard & Reefer',
    priority: 'High',
  });
  const [submitting, setSubmitting] = useState(false);

  if (!data) return null;

  const incomingShips = data.ships.filter((s) => s.status === 'Incoming');
  const activeRec = data.incoming_recommendations?.[selectedShipId];

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      const updated = await onRegisterShip({
        ...form,
        cargo_quantity: Number(form.cargo_quantity),
      });
      const newest = updated.ships[updated.ships.length - 1];
      if (newest) setSelectedShipId(newest.id);
      setForm({ ...form, name: '' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyRecommended = async () => {
    if (!activeRec?.recommended_resources) return;
    const rec = activeRec.recommended_resources;
    setSubmitting(true);
    try {
      const updated = await onAllocateBundle({
        ship_id: selectedShipId,
        dock_id: rec.dock?.dock_id || 'D-02',
        crane_id: rec.crane?.id,
        vehicle_id: rec.vehicle?.id,
        driver_id: rec.driver?.id,
      });
      const nextIncoming = updated.ships.find((s) => s.status === 'Incoming');
      if (nextIncoming) setSelectedShipId(nextIncoming.id);
    } finally {
      setSubmitting(false);
    }
  };

  const renderScoreBar = (label, score) => (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-24 text-slate-400 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${Math.min(100, score)}%` }} />
      </div>
      <span className="w-8 text-right font-semibold text-slate-200">{score}</span>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Top Grid: Register Ship + Dock Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Register Incoming Ship */}
        <form onSubmit={handleRegister} className="bg-slate-900/75 border border-slate-800 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-cyan-400" />
            Register Incoming Vessel
          </h3>
          <div className="space-y-2.5 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Ship Name</label>
              <input
                type="text"
                required
                placeholder="e.g. MV Bharat Express"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-cyan-400 outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 mb-1">Expected Arrival (ETA)</label>
                <input
                  type="text"
                  value={form.eta}
                  onChange={(e) => setForm({ ...form, eta: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Cargo (TEU)</label>
                <input
                  type="number"
                  min="50"
                  max="1000"
                  value={form.cargo_quantity}
                  onChange={(e) => setForm({ ...form, cargo_quantity: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 mb-1">Cargo Type</label>
                <select
                  value={form.cargo_type}
                  onChange={(e) => setForm({ ...form, cargo_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none"
                >
                  <option>Standard & Reefer</option>
                  <option>Pharma Reefer</option>
                  <option>Standard Containers</option>
                  <option>Industrial & Bulk</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none"
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
          >
            Register Ship & Compute Dock AI Recommendation
          </button>
        </form>

        {/* Dock Availability Cards */}
        <div className="lg:col-span-2 bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Anchor className="w-4 h-4 text-emerald-400" />
              Berth & Dock Status ({data.docks.length} Berths)
            </h3>
            <span className="text-xs text-slate-400">Live Occupancy: {data.kpis.dock_occupancy_pct}%</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.docks.map((d) => {
              const badge =
                d.status === 'Available'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : d.status === 'Occupied'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30';
              return (
                <div key={d.id} className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">{d.id} — {d.name}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badge}`}>{d.status}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-2 flex justify-between">
                    <span>Max Capacity: <strong className="text-slate-200">{d.max_capacity} TEU</strong></span>
                    <span>Ship: <strong className="text-cyan-300">{d.current_ship_id || 'Open'}</strong></span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Assigned Cranes: {d.crane_ids || 'None'}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ship Queue Table */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
          <Ship className="w-4 h-4 text-cyan-400" />
          Vessel Arrival & Berth Queue
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3">Ship ID</th>
                <th className="py-2 pr-3">Vessel Name</th>
                <th className="py-2 pr-3">ETA</th>
                <th className="py-2 pr-3">Cargo</th>
                <th className="py-2 pr-3">Priority</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Dock</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.ships.map((s) => (
                <tr key={s.id} className={`border-b border-slate-800/60 ${selectedShipId === s.id ? 'bg-cyan-500/10' : ''}`}>
                  <td className="py-2.5 pr-3 font-bold text-cyan-300">{s.id}</td>
                  <td className="py-2.5 pr-3 font-medium text-white">{s.name}</td>
                  <td className="py-2.5 pr-3 text-slate-300">{s.eta}</td>
                  <td className="py-2.5 pr-3 text-slate-300">{s.cargo_quantity} ({s.cargo_type})</td>
                  <td className="py-2.5 pr-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      s.priority === 'High' ? 'bg-rose-500/20 text-rose-300' : s.priority === 'Medium' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-700 text-slate-300'
                    }`}>
                      {s.priority}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className={s.status === 'Delayed' ? 'text-rose-400 font-semibold' : s.status === 'Docked' ? 'text-emerald-400 font-semibold' : 'text-sky-300'}>
                      {s.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-slate-200 font-semibold">{s.assigned_dock || 'Pending AI'}</td>
                  <td className="py-2.5 text-right">
                    {s.status === 'Incoming' ? (
                      <button
                        onClick={() => setSelectedShipId(s.id)}
                        className="px-2.5 py-1 rounded bg-cyan-600/80 hover:bg-cyan-500 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Inspect AI Plan
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">Assigned</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODULE 3: Smart Resource Allocation Engine (Weighted Scoring + Explainable AI) */}
      <div className="bg-slate-900/80 border border-cyan-500/30 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              Smart Resource Allocation Engine & Explainable AI
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Weighted scoring model: <strong className="text-slate-200">Availability 30%</strong> •{' '}
              <strong className="text-slate-200">Health 25%</strong> •{' '}
              <strong className="text-slate-200">Distance 20%</strong> •{' '}
              <strong className="text-slate-200">Fuel/Readiness 15%</strong> •{' '}
              <strong className="text-slate-200">Workload 10%</strong>
            </p>
          </div>
          {incomingShips.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={selectedShipId}
                onChange={(e) => setSelectedShipId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                {incomingShips.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} — {s.name} ({s.priority})
                  </option>
                ))}
              </select>
              {activeRec && (
                <button
                  onClick={handleApplyRecommended}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-950/50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Apply Complete AI Allocation
                </button>
              )}
            </div>
          )}
        </div>

        {activeRec ? (
          <>
            {/* Recommended Bundle Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { title: 'Dock', item: activeRec.recommended_resources.dock, idKey: 'dock_id', sub: activeRec.recommended_resources.dock?.name, icon: Anchor, color: 'text-emerald-400' },
                { title: 'Crane', item: activeRec.recommended_resources.crane, idKey: 'id', sub: activeRec.recommended_resources.crane?.name, icon: Cpu, color: 'text-cyan-400' },
                { title: 'Vehicle', item: activeRec.recommended_resources.vehicle, idKey: 'id', sub: activeRec.recommended_resources.vehicle?.name, icon: Truck, color: 'text-sky-400' },
                { title: 'Driver', item: activeRec.recommended_resources.driver, idKey: 'id', sub: activeRec.recommended_resources.driver?.name, icon: UserCheck, color: 'text-indigo-400' },
              ].map((card) => {
                const Icon = card.icon;
                const item = card.item;
                if (!item) return null;
                return (
                  <div key={card.title} className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                        <Icon className={`w-4 h-4 ${card.color}`} />
                        Best {card.title}
                      </span>
                      <span className="text-xs font-black px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                        Score {item.score}
                      </span>
                    </div>
                    <div>
                      <div className="text-lg font-extrabold text-white">{item[card.idKey]}</div>
                      <div className="text-[11px] text-slate-400">{card.sub}</div>
                    </div>
                    <ul className="space-y-1 pt-1 border-t border-slate-800/80">
                      {(item.reasons || []).slice(0, 3).map((r, i) => (
                        <li key={i} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                          <span className="text-emerald-400 mt-0.5">•</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            {/* Detailed Weighted Candidate Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
                  Crane Candidate Scoring Breakdown
                </h4>
                <div className="space-y-3">
                  {activeRec.rankings.cranes.slice(0, 3).map((c, idx) => (
                    <div key={c.id} className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-white">
                          #{idx + 1} {c.id} ({c.name})
                        </span>
                        <span className="font-bold text-cyan-300">{c.score} pts</span>
                      </div>
                      {renderScoreBar('Availability (30%)', c.breakdown.availability)}
                      {renderScoreBar('Health (25%)', c.breakdown.health)}
                      {renderScoreBar('Distance (20%)', c.breakdown.distance)}
                      {renderScoreBar('Readiness (15%)', c.breakdown.fuel_or_readiness)}
                      {renderScoreBar('Workload (10%)', c.breakdown.workload)}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
                  Vehicle Candidate Scoring Breakdown
                </h4>
                <div className="space-y-3">
                  {activeRec.rankings.vehicles.slice(0, 3).map((v, idx) => (
                    <div key={v.id} className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-white">
                          #{idx + 1} {v.id} ({v.name})
                        </span>
                        <span className="font-bold text-sky-300">{v.score} pts</span>
                      </div>
                      {renderScoreBar('Availability (30%)', v.breakdown.availability)}
                      {renderScoreBar('Health (25%)', v.breakdown.health)}
                      {renderScoreBar('Distance (20%)', v.breakdown.distance)}
                      {renderScoreBar('Fuel Level (15%)', v.breakdown.fuel_or_readiness)}
                      {renderScoreBar('Workload (10%)', v.breakdown.workload)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="p-6 text-center bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-400">
            All incoming vessels have been berthed and allocated! Register a new ship above to generate live dock & resource recommendations.
          </div>
        )}
      </div>
    </div>
  );
}
