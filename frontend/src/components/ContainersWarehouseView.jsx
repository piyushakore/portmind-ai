import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Box,
  CheckCircle2,
  Search,
  Thermometer,
  Warehouse,
} from 'lucide-react';

const LIFECYCLE_STAGES = ['WAITING QUEUE', 'ALLOCATED', 'LOADING SLOT', 'IN TRANSIT', 'DELIVERED'];

export default function ContainersWarehouseView({ data, onAdvanceContainer }) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('CONT-1024');

  if (!data) return null;

  const filtered = data.containers.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.id.toLowerCase().includes(q) ||
      c.bol_number.toLowerCase().includes(q) ||
      c.booking_number.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q) ||
      c.container_type.toLowerCase().includes(q)
    );
  });

  const activeContainer = data.containers.find((c) => c.id === selectedId) || filtered[0] || data.containers[0];
  const activeStageIdx = activeContainer ? LIFECYCLE_STAGES.indexOf(activeContainer.status) : 0;

  return (
    <div className="space-y-6">
      {/* MODULE 5: Container Logistics & Tracking */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Box className="w-5 h-5 text-cyan-400" />
              Container Logistics & Lifecycle Tracking
            </h2>
            <p className="text-xs text-slate-400">
              Search by Container ID (e.g. <span className="text-cyan-300 font-semibold">CONT-1024</span>), Bill of Lading, or Booking Number.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search CONT-1024, BOL-99421..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-cyan-400 outline-none"
            />
          </div>
        </div>

        {/* Selected Container Lifecycle Pipeline */}
        {activeContainer && (
          <div className="bg-slate-950/85 border border-cyan-500/30 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-white">{activeContainer.id}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-semibold">
                    {activeContainer.container_type}
                  </span>
                  <span className={`text-[11px] px-2 py-0.5 rounded font-bold ${
                    activeContainer.priority === 'High' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {activeContainer.priority} Priority
                  </span>
                  {activeContainer.delayed === 1 && (
                    <span className="text-[11px] px-2 py-0.5 rounded bg-rose-600 text-white font-bold">DELAYED</span>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  BOL: <strong className="text-slate-200">{activeContainer.bol_number}</strong> • Booking:{' '}
                  <strong className="text-slate-200">{activeContainer.booking_number}</strong> • Ship:{' '}
                  <strong className="text-cyan-300">{activeContainer.assigned_ship}</strong> • Vehicle:{' '}
                  <strong className="text-sky-300">{activeContainer.assigned_vehicle || 'Unassigned'}</strong>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs flex items-center gap-1.5">
                  <Thermometer className="w-4 h-4 text-cyan-400" />
                  <span className="text-slate-300">Condition: <strong className="text-white">{activeContainer.condition_status}</strong></span>
                </div>
                {activeContainer.status !== 'DELIVERED' && (
                  <button
                    onClick={() => onAdvanceContainer(activeContainer.id, activeContainer.destination_warehouse)}
                    className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                  >
                    Advance Stage
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 5-Stage Visual Pipeline */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {LIFECYCLE_STAGES.map((stage, idx) => {
                const done = idx < activeStageIdx;
                const curr = idx === activeStageIdx;
                return (
                  <div
                    key={stage}
                    className={`p-2.5 rounded-lg border text-center transition ${
                      curr
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : done
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-900/60 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="text-[10px] font-bold tracking-wide">{stage}</div>
                    <div className="text-[10px] mt-1">
                      {curr ? 'Active Step' : done ? 'Completed' : 'Pending'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-400">Current Location:</span>{' '}
                <strong className="text-white">{activeContainer.location}</strong>
              </div>
              <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-400">Destination:</span>{' '}
                <strong className="text-emerald-300">{activeContainer.destination_warehouse}</strong>
              </div>
              <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-400">Est. Delivery:</span>{' '}
                <strong className="text-cyan-300">{activeContainer.eta_delivery}</strong>
              </div>
              <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-400">Sensor Temp:</span>{' '}
                <strong className="text-white">{activeContainer.temperature_c}°C</strong>
              </div>
            </div>
          </div>
        )}

        {/* Container Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3">Container ID</th>
                <th className="py-2 pr-3">BOL / Booking</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Location</th>
                <th className="py-2 pr-3">Ship / Vehicle</th>
                <th className="py-2 pr-3">Destination</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`border-b border-slate-800/60 cursor-pointer hover:bg-slate-800/40 ${
                    activeContainer?.id === c.id ? 'bg-cyan-500/10' : ''
                  }`}
                >
                  <td className="py-2.5 pr-3 font-bold text-cyan-300">{c.id}</td>
                  <td className="py-2.5 pr-3 text-slate-300">{c.bol_number} / {c.booking_number}</td>
                  <td className="py-2.5 pr-3 text-slate-200">{c.container_type} ({c.priority})</td>
                  <td className="py-2.5 pr-3 text-slate-300">{c.location}</td>
                  <td className="py-2.5 pr-3 text-slate-300">{c.assigned_ship} / {c.assigned_vehicle || '—'}</td>
                  <td className="py-2.5 pr-3 text-emerald-300 font-semibold">{c.destination_warehouse}</td>
                  <td className="py-2.5 pr-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      c.delayed ? 'bg-rose-500/20 text-rose-300' :
                      c.status === 'DELIVERED' ? 'bg-emerald-500/20 text-emerald-300' :
                      'bg-sky-500/20 text-sky-300'
                    }`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    {c.status !== 'DELIVERED' ? (
                      <button
                        onClick={() => onAdvanceContainer(c.id, c.destination_warehouse)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-600 text-slate-200 hover:text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Next Stage
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-400 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Done
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODULE 6: Warehouse & Yard Management */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Warehouse className="w-5 h-5 text-emerald-400" />
              Warehouse & Yard Capacity Management
            </h2>
            <p className="text-xs text-slate-400">
              Total Capacity: <strong className="text-white">{data.kpis.warehouse_capacity}</strong> • Occupied:{' '}
              <strong className="text-cyan-300">{data.kpis.warehouse_occupied}</strong> • Free:{' '}
              <strong className="text-emerald-300">{data.kpis.warehouse_capacity - data.kpis.warehouse_occupied}</strong>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.warehouses_enriched.map((w) => {
            const isCrit = w.status === 'Critical';
            const isHigh = w.status === 'High';
            return (
              <div
                key={w.id}
                className={`p-4 rounded-xl border space-y-3 ${
                  isCrit
                    ? 'bg-rose-950/25 border-rose-500/40'
                    : isHigh
                    ? 'bg-amber-950/20 border-amber-500/40'
                    : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-bold text-white">{w.id} — {w.yard_zone}</div>
                    <div className="text-[11px] text-slate-400">{w.name}</div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    isCrit ? 'bg-rose-500/20 text-rose-300' : isHigh ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                  }`}>
                    {w.status}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Occupied: <strong className="text-white">{w.occupied} / {w.capacity}</strong></span>
                    <span className="font-bold text-white">{w.occupancy_pct}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${isCrit ? 'bg-rose-500' : isHigh ? 'bg-amber-400' : 'bg-emerald-400'}`}
                      style={{ width: `${w.occupancy_pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Available: <strong className="text-emerald-300">{w.available_space} slots</strong></span>
                  <span>Temp Monitor: <strong className="text-cyan-300">{w.avg_temp}°C</strong></span>
                </div>

                {w.alternative_recommendation && (
                  <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{w.alternative_recommendation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
