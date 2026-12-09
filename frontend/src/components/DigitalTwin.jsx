import React, { useState } from 'react';
import {
  Anchor,
  AlertTriangle,
  Box,
  CheckCircle2,
  Cpu,
  Fuel,
  Gauge,
  Navigation,
  RefreshCw,
  Ship,
  TrainFront,
  Truck,
  Warehouse,
  Wrench,
  Zap,
} from 'lucide-react';

const DOCK_COORDS = {
  'D-01': { x: 85, y: 175, w: 175, h: 68 },
  'D-02': { x: 295, y: 175, w: 175, h: 68 },
  'D-03': { x: 505, y: 175, w: 175, h: 68 },
  'D-04': { x: 715, y: 175, w: 175, h: 68 },
};

const WH_COORDS = {
  'WH-01': { x: 95, y: 400, w: 215, h: 86 },
  'WH-02': { x: 380, y: 400, w: 215, h: 86 },
  'WH-03': { x: 665, y: 400, w: 215, h: 86 },
};

export default function DigitalTwin({
  data,
  activeRipple,
  onToggleCrane,
  onRefuelVehicle,
  onExecuteDispatch,
  onTriggerRipple,
  onNavigateModule,
}) {
  const [selected, setSelected] = useState(null);
  const [showRippleOverlay, setShowRippleOverlay] = useState(true);

  if (!data) return null;

  const incomingShips = data.ships.filter((s) => s.status === 'Incoming' || s.status === 'Delayed' && !s.assigned_dock);
  const dockedShipsByDock = {};
  data.ships.forEach((s) => {
    if (s.assigned_dock) dockedShipsByDock[s.assigned_dock] = s;
  });

  const isAffected = (id) => {
    if (!activeRipple || !showRippleOverlay) return false;
    return activeRipple.ripple_nodes?.some((n) => n.id === id);
  };

  const getDockColors = (status) => {
    if (status === 'Occupied') return { fill: '#0f2942', stroke: '#38bdf8', badge: '#0284c7', text: 'OCCUPIED' };
    if (status === 'Available') return { fill: '#0b2e26', stroke: '#34d399', badge: '#059669', text: 'AVAILABLE' };
    return { fill: '#2c1e12', stroke: '#f59e0b', badge: '#d97706', text: 'MAINTENANCE' };
  };

  const getCraneColor = (status) => {
    if (status === 'Active') return '#22d3ee';
    if (status === 'Idle') return '#34d399';
    return '#f43f5e';
  };

  const getVehicleCoords = (v, idx) => {
    if (v.location.includes('D-01')) return { x: 165 + (idx % 2) * 48, y: 282 };
    if (v.location.includes('D-02')) return { x: 365, y: 282 };
    if (v.location.includes('Yard A') || v.location.includes('WH-01')) return { x: 175, y: 345 };
    if (v.location.includes('Yard B') || v.location.includes('WH-02')) return { x: 465, y: 345 };
    if (v.location.includes('Repair')) return { x: 805, y: 310 };
    return { x: 310 + idx * 55, y: 316 };
  };

  const renderInspector = () => {
    if (!selected) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8 text-slate-400">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-3">
            <Cpu className="w-6 h-6 text-cyan-400" />
          </div>
          <p className="text-sm font-semibold text-slate-200">Interactive Asset Inspector</p>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Click any <span className="text-cyan-400">Ship</span>, <span className="text-emerald-400">Dock</span>,{' '}
            <span className="text-amber-400">Crane</span>, <span className="text-sky-400">Vehicle</span>,{' '}
            <span className="text-rose-400">Warehouse</span>, or <span className="text-violet-400">Dispatch</span> on the Digital Twin map to inspect live telemetry and trigger actions.
          </p>
        </div>
      );
    }

    const { type, item } = selected;

    if (type === 'ship') {
      const rec = data.incoming_recommendations?.[item.id];
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              Vessel • {item.id}
            </span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded ${item.priority === 'High' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>
              {item.priority} Priority
            </span>
          </div>
          <div>
            <h4 className="text-base font-bold text-white">{item.name}</h4>
            <p className="text-xs text-slate-400">{item.cargo_type} • {item.cargo_quantity} TEU</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Status</div>
              <div className="font-semibold text-slate-100 mt-0.5">{item.status}</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Dock / ETA</div>
              <div className="font-semibold text-slate-100 mt-0.5">{item.assigned_dock || item.eta}</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Est. Turnaround</div>
              <div className="font-semibold text-cyan-300 mt-0.5">{item.turnaround_hours} hrs</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Delay</div>
              <div className={`font-semibold mt-0.5 ${item.delay_minutes > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {item.delay_minutes > 0 ? `+${item.delay_minutes} min` : 'On Schedule'}
              </div>
            </div>
          </div>
          {rec?.recommended_dock && (
            <div className="bg-cyan-950/40 border border-cyan-500/30 rounded-lg p-2.5 text-xs">
              <div className="font-semibold text-cyan-300 mb-1">AI Recommended Berth: {rec.recommended_dock.dock_id}</div>
              <p className="text-slate-300">{rec.recommended_dock.reasons?.[0]}</p>
            </div>
          )}
          <button
            onClick={() => onNavigateModule('ships')}
            className="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition cursor-pointer"
          >
            Open in Ship & Dock Allocation →
          </button>
        </div>
      );
    }

    if (type === 'dock') {
      const dockCranes = data.cranes.filter((c) => c.assigned_dock === item.id);
      return (
        <div className="space-y-3">
          <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Berth • {item.id}
          </span>
          <div>
            <h4 className="text-base font-bold text-white">{item.name}</h4>
            <p className="text-xs text-slate-400">Max Capacity: {item.max_capacity} TEU</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Berth Status</div>
              <div className="font-semibold text-white mt-0.5">{item.status}</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Current Ship</div>
              <div className="font-semibold text-cyan-300 mt-0.5">{item.current_ship_id || 'None'}</div>
            </div>
          </div>
          <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800 text-xs">
            <div className="text-slate-400 mb-1.5">Assigned Quay Cranes ({dockCranes.length})</div>
            {dockCranes.length === 0 ? (
              <div className="text-slate-500">No active cranes positioned</div>
            ) : (
              dockCranes.map((c) => (
                <div key={c.id} className="flex justify-between items-center py-1 border-t border-slate-800/80 first:border-t-0">
                  <span className="text-slate-200 font-medium">{c.id} ({c.name})</span>
                  <span className={c.status === 'Offline' ? 'text-rose-400 font-semibold' : 'text-emerald-400'}>{c.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (type === 'crane') {
      return (
        <div className="space-y-3">
          <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Quay Crane • {item.id}
          </span>
          <div>
            <h4 className="text-base font-bold text-white">{item.name}</h4>
            <p className="text-xs text-slate-400">{item.crane_type} • Dock {item.assigned_dock || 'Unassigned'}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Operating Status</div>
              <div className={`font-semibold mt-0.5 ${item.status === 'Offline' ? 'text-rose-400' : 'text-emerald-400'}`}>{item.status}</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Equipment Health</div>
              <div className="font-semibold text-cyan-300 mt-0.5">{item.health}%</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Workload</div>
              <div className="font-semibold text-white mt-0.5">{item.workload}%</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Service Hours</div>
              <div className="font-semibold text-amber-300 mt-0.5">{item.hours_since_service} hrs</div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => onToggleCrane(item.id)}
              className={`w-full py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                item.status === 'Offline'
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              {item.status === 'Offline' ? `Restore ${item.id} Online` : `Simulate ${item.id} Offline`}
            </button>
            <button
              onClick={() => onTriggerRipple('crane_failure', item.id)}
              className="w-full py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold transition cursor-pointer"
            >
              Run Ripple Effect Analysis for {item.id}
            </button>
          </div>
        </div>
      );
    }

    if (type === 'vehicle') {
      return (
        <div className="space-y-3">
          <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
            Transport Vehicle • {item.id}
          </span>
          <div>
            <h4 className="text-base font-bold text-white">{item.vehicle_type}</h4>
            <p className="text-xs text-slate-400">Location: {item.location} • Driver: {item.assigned_driver || 'Unassigned'}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Fuel Level</div>
              <div className={`font-semibold mt-0.5 ${item.fuel_level < 35 ? 'text-rose-400' : 'text-emerald-400'}`}>{item.fuel_level}%</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Health</div>
              <div className="font-semibold text-cyan-300 mt-0.5">{item.health}%</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Availability</div>
              <div className="font-semibold text-white mt-0.5">{item.availability}</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Assigned Cargo</div>
              <div className="font-semibold text-amber-300 mt-0.5">{item.assigned_container || 'Standby'}</div>
            </div>
          </div>
          {item.fuel_level < 90 && (
            <button
              onClick={() => onRefuelVehicle(item.id)}
              className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              Refuel {item.id} to 98%
            </button>
          )}
        </div>
      );
    }

    if (type === 'warehouse') {
      return (
        <div className="space-y-3">
          <span className={`text-xs uppercase tracking-wider px-2 py-0.5 rounded border ${
            item.status === 'Critical'
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          }`}>
            {item.yard_zone} • {item.id}
          </span>
          <div>
            <h4 className="text-base font-bold text-white">{item.name}</h4>
            <p className="text-xs text-slate-400">Avg Sensor Temp: {item.avg_temp}°C</p>
          </div>
          <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800 text-xs">
            <div className="flex justify-between mb-1">
              <span className="text-slate-400">Occupancy</span>
              <span className="font-bold text-white">{item.occupied} / {item.capacity} ({item.occupancy_pct}%)</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${item.status === 'Critical' ? 'bg-rose-500' : item.status === 'High' ? 'bg-amber-400' : 'bg-emerald-400'}`}
                style={{ width: `${item.occupancy_pct}%` }}
              />
            </div>
          </div>
          {item.alternative_recommendation && (
            <div className="bg-rose-950/40 border border-rose-500/30 rounded-lg p-2.5 text-xs text-rose-200">
              <div className="font-semibold mb-0.5">AI Overflow Warning</div>
              {item.alternative_recommendation}
            </div>
          )}
          <button
            onClick={() => onNavigateModule('warehouse')}
            className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition cursor-pointer"
          >
            Manage Warehouse & Yards →
          </button>
        </div>
      );
    }

    if (type === 'dispatch') {
      return (
        <div className="space-y-3">
          <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
            {item.mode} Dispatch • {item.id}
          </span>
          <div>
            <h4 className="text-base font-bold text-white">{item.route_name}</h4>
            <p className="text-xs text-slate-400">Containers: {item.container_ids}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Gate Pass</div>
              <div className="font-semibold text-white mt-0.5">{item.gate_pass_status}</div>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400">Delivery Status</div>
              <div className="font-semibold text-cyan-300 mt-0.5">{item.delivery_status}</div>
            </div>
          </div>
          {item.delivery_status !== 'Dispatched' && (
            <button
              onClick={() => onExecuteDispatch(item.id)}
              className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              Clear Gate-Pass & Dispatch Now
            </button>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Navigation className="w-5 h-5 text-cyan-400" />
            Interactive Port Digital Twin (Live 2D Simulation)
          </h2>
          <p className="text-xs text-slate-400">
            Synchronized real-time twin reflecting berth occupancy, quay crane status, vehicle haulage, warehouse fill, and dispatch gates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeRipple && (
            <button
              onClick={() => setShowRippleOverlay((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                showRippleOverlay
                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {showRippleOverlay ? 'Ripple Overlay: ON' : 'Ripple Overlay: OFF'}
            </button>
          )}
          <button
            onClick={() => onTriggerRipple('crane_failure', 'C-02')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 transition cursor-pointer flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5" />
            Simulate Crane C-02 Failure
          </button>
        </div>
      </div>

      {/* Main Twin + Inspector Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* SVG Canvas */}
        <div className="xl:col-span-3 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl relative">
          {/* Legend bar */}
          <div className="flex flex-wrap items-center gap-4 px-4 py-2 bg-slate-900/90 border-b border-slate-800 text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Available / Healthy</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Active / Occupied</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Maintenance / High Load</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Offline / Critical / Ripple Impact</span>
          </div>

          <svg viewBox="0 0 960 610" className="w-full h-auto select-none bg-[#030b17]">
            <defs>
              <linearGradient id="oceanGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#041830" />
                <stop offset="100%" stopColor="#07284a" />
              </linearGradient>
              <linearGradient id="landGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0c1526" />
                <stop offset="100%" stopColor="#09101d" />
              </linearGradient>
              <pattern id="gridPat" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1e293b" strokeWidth="0.6" strokeOpacity="0.45" />
              </pattern>
              <filter id="glowRed" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Ocean Approach Zone */}
            <rect x="0" y="0" width="960" height="170" fill="url(#oceanGrad)" />
            <path d="M0 45 Q 120 35, 240 45 T 480 45 T 720 45 T 960 45" fill="none" stroke="#0e4273" strokeWidth="1.2" opacity="0.6" />
            <path d="M0 95 Q 160 85, 320 95 T 640 95 T 960 95" fill="none" stroke="#0e4273" strokeWidth="1" opacity="0.45" />
            <text x="20" y="24" fill="#38bdf8" fontSize="11" fontWeight="700" letterSpacing="1.5" opacity="0.85">
              MARITIME APPROACH CHANNEL & ANCHORAGE
            </text>

            {/* Land Terminal Apron */}
            <rect x="0" y="170" width="960" height="440" fill="url(#landGrad)" />
            <rect x="0" y="170" width="960" height="440" fill="url(#gridPat)" />

            {/* Quay Concrete Edge */}
            <rect x="0" y="164" width="960" height="12" fill="#334155" />
            <line x1="0" y1="164" x2="960" y2="164" stroke="#64748b" strokeWidth="2" />

            {/* Haulage Corridor Road */}
            <rect x="50" y="270" width="860" height="92" rx="10" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />
            <line x1="65" y1="316" x2="895" y2="316" stroke="#334155" strokeWidth="2" strokeDasharray="12 10" />
            <text x="64" y="286" fill="#64748b" fontSize="10" fontWeight="700" letterSpacing="1.2">
              AUTOMATED HAULAGE CORRIDOR & CONTAINER STAGING YARDS (YARD A / B / C)
            </text>

            {/* Animated Flow Lines from Occupied Docks to Warehouses */}
            <path d="M 172 245 L 172 316 L 200 400" fill="none" stroke="#0ea5e9" strokeWidth="2" className="animate-dash-flow" opacity="0.55" />
            <path d="M 382 245 L 382 316 L 485 400" fill="none" stroke="#10b981" strokeWidth="2" className="animate-dash-flow" opacity="0.4" />

            {/* Incoming Ships in Approach Channel */}
            {incomingShips.map((ship, idx) => {
              const sx = 110 + idx * 225;
              const sy = 76;
              const affected = isAffected(ship.id);
              return (
                <g
                  key={ship.id}
                  className="cursor-pointer transition-transform"
                  onClick={() => setSelected({ type: 'ship', item: ship })}
                >
                  {affected && (
                    <rect x={sx - 12} y={sy - 14} width="164" height="58" rx="12" fill="none" stroke="#f43f5e" strokeWidth="2.5" className="animate-pulse-slow" filter="url(#glowRed)" />
                  )}
                  {/* Vessel Hull */}
                  <path
                    d={`M ${sx} ${sy + 14} L ${sx + 115} ${sy + 14} L ${sx + 138} ${sy + 2} L ${sx + 125} ${sy + 32} L ${sx + 10} ${sy + 32} Z`}
                    fill={ship.priority === 'High' ? '#0c4a6e' : '#1e293b'}
                    stroke={ship.delay_minutes > 0 ? '#f43f5e' : '#38bdf8'}
                    strokeWidth="2"
                  />
                  {/* Container Stacks on deck */}
                  <rect x={sx + 22} y={sy + 2} width="22" height="11" rx="2" fill="#22d3ee" />
                  <rect x={sx + 48} y={sy + 2} width="22" height="11" rx="2" fill="#f59e0b" />
                  <rect x={sx + 74} y={sy + 2} width="22" height="11" rx="2" fill="#34d399" />
                  <rect x={sx + 100} y={sy - 2} width="14" height="15" rx="2" fill="#e2e8f0" />
                  <text x={sx + 68} y={sy + 48} textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="700">
                    {ship.id} • {ship.cargo_quantity} TEU
                  </text>
                  <text x={sx + 68} y={sy + 61} textAnchor="middle" fill={ship.delay_minutes > 0 ? '#fda4af' : '#7dd3fc'} fontSize="9.5">
                    {ship.eta} ({ship.priority})
                  </text>
                </g>
              );
            })}

            {/* Docks & Docked Ships */}
            {data.docks.map((dock) => {
              const pos = DOCK_COORDS[dock.id];
              if (!pos) return null;
              const col = getDockColors(dock.status);
              const dockedShip = dockedShipsByDock[dock.id];
              const dockAffected = isAffected(dock.id);

              return (
                <g key={dock.id}>
                  <g className="cursor-pointer" onClick={() => setSelected({ type: 'dock', item: dock })}>
                    {dockAffected && (
                      <rect x={pos.x - 5} y={pos.y - 5} width={pos.w + 10} height={pos.h + 10} rx="12" fill="none" stroke="#f43f5e" strokeWidth="2.5" className="animate-pulse-slow" />
                    )}
                    <rect
                      x={pos.x}
                      y={pos.y}
                      width={pos.w}
                      height={pos.h}
                      rx="8"
                      fill={col.fill}
                      stroke={col.stroke}
                      strokeWidth="2"
                    />
                    <text x={pos.x + 12} y={pos.y + 22} fill="#f8fafc" fontSize="13" fontWeight="800">
                      {dock.id}
                    </text>
                    <rect x={pos.x + pos.w - 88} y={pos.y + 8} width="78" height="18" rx="4" fill={col.badge} opacity="0.9" />
                    <text x={pos.x + pos.w - 49} y={pos.y + 20} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">
                      {col.text}
                    </text>
                    <text x={pos.x + 12} y={pos.y + 40} fill="#94a3b8" fontSize="10">
                      {dock.name}
                    </text>
                    <text x={pos.x + 12} y={pos.y + 56} fill="#cbd5e1" fontSize="10" fontWeight="600">
                      {dockedShip ? `Berthed: ${dockedShip.id} (${dockedShip.cargo_quantity} TEU)` : `Max Cap: ${dock.max_capacity} TEU`}
                    </text>
                  </g>

                  {/* Render Berthed Ship right above dock in water */}
                  {dockedShip && (
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelected({ type: 'ship', item: dockedShip })}
                    >
                      {isAffected(dockedShip.id) && (
                        <rect x={pos.x + 8} y={pos.y - 54} width="158" height="44" rx="10" fill="none" stroke="#f43f5e" strokeWidth="2.5" className="animate-pulse-slow" filter="url(#glowRed)" />
                      )}
                      <path
                        d={`M ${pos.x + 14} ${pos.y - 30} L ${pos.x + 145} ${pos.y - 30} L ${pos.x + 162} ${pos.y - 42} L ${pos.x + 150} ${pos.y - 14} L ${pos.x + 22} ${pos.y - 14} Z`}
                        fill="#0e7490"
                        stroke={dockedShip.delay_minutes > 0 ? '#f43f5e' : '#22d3ee'}
                        strokeWidth="2"
                      />
                      <rect x={pos.x + 32} y={pos.y - 42} width="24" height="11" rx="2" fill="#38bdf8" />
                      <rect x={pos.x + 60} y={pos.y - 42} width="24" height="11" rx="2" fill="#f59e0b" />
                      <rect x={pos.x + 88} y={pos.y - 42} width="24" height="11" rx="2" fill="#34d399" />
                      <text x={pos.x + 88} y={pos.y - 18} textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="700">
                        {dockedShip.id} {dockedShip.delay_minutes > 0 ? `(DELAY +${dockedShip.delay_minutes}m)` : ''}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Quay Cranes */}
            {data.cranes.map((crane, idx) => {
              const dockPos = DOCK_COORDS[crane.assigned_dock] || DOCK_COORDS['D-02'];
              const offset = crane.id === 'C-02' ? 112 : 42;
              const cx = dockPos.x + offset;
              const cy = dockPos.y - 8;
              const color = getCraneColor(crane.status);
              const affected = isAffected(crane.id) || crane.status === 'Offline';

              return (
                <g
                  key={crane.id}
                  className="cursor-pointer"
                  onClick={() => setSelected({ type: 'crane', item: crane })}
                >
                  {affected && (
                    <circle cx={cx} cy={cy} r="22" fill="#f43f5e" opacity="0.24" className="animate-pulse-slow" />
                  )}
                  {/* Crane boom extending over water */}
                  <line x1={cx} y1={cy + 14} x2={cx} y2={cy - 34} stroke={color} strokeWidth="4" strokeLinecap="round" />
                  <line x1={cx - 12} y1={cy + 6} x2={cx + 12} y2={cy + 6} stroke={color} strokeWidth="3" />
                  <circle cx={cx} cy={cy + 6} r="9" fill="#0f172a" stroke={color} strokeWidth="2.5" />
                  <text x={cx} y={cy + 9.5} textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="800">
                    {crane.id}
                  </text>
                </g>
              );
            })}

            {/* Vehicles on Haulage Lanes */}
            {data.vehicles.map((v, idx) => {
              const vc = getVehicleCoords(v, idx);
              const color =
                v.availability === 'Maintenance'
                  ? '#f59e0b'
                  : v.availability === 'Assigned'
                  ? '#38bdf8'
                  : '#34d399';
              const affected = isAffected(v.id);

              return (
                <g
                  key={v.id}
                  className="cursor-pointer"
                  onClick={() => setSelected({ type: 'vehicle', item: v })}
                >
                  {affected && (
                    <circle cx={vc.x + 22} cy={vc.y + 11} r="22" fill="#f43f5e" opacity="0.28" className="animate-pulse-slow" />
                  )}
                  <rect
                    x={vc.x}
                    y={vc.y}
                    width="48"
                    height="24"
                    rx="5"
                    fill="#1e293b"
                    stroke={color}
                    strokeWidth="2"
                  />
                  <text x={vc.x + 24} y={vc.y + 14} textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="800">
                    {v.id}
                  </text>
                  {/* Mini fuel bar */}
                  <rect x={vc.x + 6} y={vc.y + 18} width="36" height="3" rx="1.5" fill="#0f172a" />
                  <rect
                    x={vc.x + 6}
                    y={vc.y + 18}
                    width={Math.max(4, (v.fuel_level / 100) * 36)}
                    height="3"
                    rx="1.5"
                    fill={v.fuel_level < 35 ? '#f43f5e' : '#34d399'}
                  />
                </g>
              );
            })}

            {/* Warehouses & Yards */}
            {data.warehouses_enriched.map((wh) => {
              const pos = WH_COORDS[wh.id];
              if (!pos) return null;
              const isCrit = wh.status === 'Critical';
              const isHigh = wh.status === 'High';
              const strokeCol = isCrit ? '#f43f5e' : isHigh ? '#f59e0b' : '#34d399';
              const barCol = isCrit ? '#f43f5e' : isHigh ? '#f59e0b' : '#10b981';

              return (
                <g
                  key={wh.id}
                  className="cursor-pointer"
                  onClick={() => setSelected({ type: 'warehouse', item: wh })}
                >
                  {(isCrit || isAffected(wh.id)) && (
                    <rect x={pos.x - 5} y={pos.y - 5} width={pos.w + 10} height={pos.h + 10} rx="12" fill="none" stroke="#f43f5e" strokeWidth="2.5" className="animate-pulse-slow" />
                  )}
                  <rect
                    x={pos.x}
                    y={pos.y}
                    width={pos.w}
                    height={pos.h}
                    rx="8"
                    fill="#0f172a"
                    stroke={strokeCol}
                    strokeWidth="2"
                  />
                  <text x={pos.x + 12} y={pos.y + 22} fill="#f8fafc" fontSize="13" fontWeight="800">
                    {wh.id} ({wh.yard_zone})
                  </text>
                  <text x={pos.x + pos.w - 12} y={pos.y + 22} textAnchor="end" fill={strokeCol} fontSize="11" fontWeight="700">
                    {wh.occupancy_pct}%
                  </text>
                  <text x={pos.x + 12} y={pos.y + 40} fill="#94a3b8" fontSize="10">
                    {wh.occupied} / {wh.capacity} TEU • {wh.avg_temp}°C
                  </text>
                  {/* Fill Bar */}
                  <rect x={pos.x + 12} y={pos.y + 54} width={pos.w - 24} height="12" rx="6" fill="#1e293b" />
                  <rect
                    x={pos.x + 12}
                    y={pos.y + 54}
                    width={Math.max(8, ((pos.w - 24) * wh.occupancy_pct) / 100)}
                    height="12"
                    rx="6"
                    fill={barCol}
                  />
                  <text x={pos.x + 12} y={pos.y + 78} fill={isCrit ? '#fda4af' : '#64748b'} fontSize="9.5" fontWeight="600">
                    {isCrit ? 'CRITICAL CAPACITY — REROUTE ADVISED' : `Free: ${wh.available_space} slots`}
                  </text>
                </g>
              );
            })}

            {/* Rail & Road Dispatch Terminals */}
            <rect x="50" y="514" width="860" height="76" rx="10" fill="#0b1322" stroke="#1e293b" strokeWidth="1.5" />
            <text x="66" y="532" fill="#a78bfa" fontSize="10" fontWeight="700" letterSpacing="1.2">
              OUTBOUND RAIL SIDING & ROAD DISPATCH GATES
            </text>
            {data.dispatches.map((dp, idx) => {
              const dx = 72 + idx * 282;
              const dy = 542;
              const statusCol =
                dp.delivery_status === 'Dispatched'
                  ? '#34d399'
                  : dp.delivery_status === 'Delayed'
                  ? '#f43f5e'
                  : '#a78bfa';

              return (
                <g
                  key={dp.id}
                  className="cursor-pointer"
                  onClick={() => setSelected({ type: 'dispatch', item: dp })}
                >
                  {isAffected(dp.id) && (
                    <rect x={dx - 4} y={dy - 4} width="262" height="44" rx="8" fill="none" stroke="#f43f5e" strokeWidth="2" className="animate-pulse-slow" />
                  )}
                  <rect x={dx} y={dy} width="254" height="36" rx="6" fill="#131c2e" stroke={statusCol} strokeWidth="1.5" />
                  <text x={dx + 10} y={dy + 15} fill="#f8fafc" fontSize="10.5" fontWeight="700">
                    {dp.id} [{dp.mode}] • {dp.scheduled_time}
                  </text>
                  <text x={dx + 10} y={dy + 29} fill="#94a3b8" fontSize="9.5">
                    {dp.container_ids} • {dp.gate_pass_status}
                  </text>
                  <text x={dx + 244} y={dy + 22} textAnchor="end" fill={statusCol} fontSize="10" fontWeight="800">
                    {dp.delivery_status.toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* Ripple Propagation Overlay Lines */}
            {activeRipple && showRippleOverlay && activeRipple.scenario_type === 'crane_failure' && (
              <g pointerEvents="none">
                <path
                  d="M 197 167 L 172 145 L 172 280 L 465 345 L 485 400 L 200 542"
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="2.8"
                  className="animate-dash-flow"
                  filter="url(#glowRed)"
                />
                <rect x="275" y="248" width="410" height="22" rx="6" fill="#4c0519" stroke="#f43f5e" strokeWidth="1.2" />
                <text x="480" y="263" textAnchor="middle" fill="#fecdd3" fontSize="10.5" fontWeight="700">
                  RIPPLE CASCADE: {activeRipple.trigger_label} → SH-101 → CONT-1024 → V-05 → DSP-04
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Right Side Inspector */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          {renderInspector()}
          <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-950/70 p-2 rounded-lg border border-slate-800/80">
              <div className="text-slate-400">Active Cranes</div>
              <div className="text-sm font-bold text-cyan-300">{data.kpis.active_cranes} / {data.cranes.length}</div>
            </div>
            <div className="bg-slate-950/70 p-2 rounded-lg border border-slate-800/80">
              <div className="text-slate-400">Dock Load</div>
              <div className="text-sm font-bold text-emerald-300">{data.kpis.dock_occupancy_pct}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
