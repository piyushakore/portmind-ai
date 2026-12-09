import React from 'react';
import {
  AlertTriangle,
  Cpu,
  Fuel,
  ShieldAlert,
  Truck,
  UserCheck,
  Wrench,
} from 'lucide-react';

export default function FleetView({ data, onRefuelVehicle, onToggleCrane }) {
  if (!data) return null;

  const getRiskStyle = (band) => {
    if (band === 'Critical') return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    if (band === 'High') return 'bg-orange-500/20 text-orange-300 border-orange-500/40';
    if (band === 'Moderate') return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
  };

  return (
    <div className="space-y-5">
      {/* Equipment Health Risk Indicator */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Equipment Health Risk Indicator (Predictive Maintenance)
            </h3>
            <p className="text-xs text-slate-400">
              Composite risk score computed from asset health, operating hours since last service, and fuel reserve.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {data.equipment_risks.slice(0, 5).map((r) => (
            <div key={r.asset_id} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-xs">{r.asset_id} ({r.asset_type})</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getRiskStyle(r.risk_band)}`}>
                  {r.risk_score}% {r.risk_band}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">{r.name} • {r.hours_since_service}h since service</div>
              <div className="text-[11px] text-slate-200 font-medium">{r.recommendation}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Cranes & Vehicles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Cranes */}
        <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <Cpu className="w-4 h-4 text-cyan-400" />
            Quay & Yard Cranes ({data.cranes.length})
          </h3>
          <div className="space-y-2.5">
            {data.cranes.map((c) => (
              <div key={c.id} className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">{c.id} — {c.name}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      c.status === 'Active' ? 'bg-cyan-500/20 text-cyan-300' :
                      c.status === 'Idle' ? 'bg-emerald-500/20 text-emerald-300' :
                      'bg-rose-500/20 text-rose-300'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {c.crane_type} • Health: <strong className="text-slate-200">{c.health}%</strong> • Dock: {c.assigned_dock || 'None'} • Workload: {c.workload}%
                  </div>
                </div>
                <button
                  onClick={() => onToggleCrane(c.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
                    c.status === 'Offline'
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white'
                  }`}
                >
                  {c.status === 'Offline' ? 'Restore' : 'Set Offline'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Vehicles */}
        <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <Truck className="w-4 h-4 text-sky-400" />
            Transport Vehicle Fleet ({data.vehicles.length})
          </h3>
          <div className="space-y-2.5">
            {data.vehicles.map((v) => (
              <div key={v.id} className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">{v.id} — {v.vehicle_type}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      v.availability === 'Available' ? 'bg-emerald-500/20 text-emerald-300' :
                      v.availability === 'Assigned' ? 'bg-sky-500/20 text-sky-300' :
                      'bg-amber-500/20 text-amber-300'
                    }`}>
                      {v.availability}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap gap-x-3">
                    <span>Loc: <strong className="text-slate-200">{v.location}</strong></span>
                    <span className={v.fuel_level < 35 ? 'text-rose-400 font-bold' : ''}>Fuel: {v.fuel_level}%</span>
                    <span>Health: {v.health}%</span>
                    <span>Cargo: {v.assigned_container || 'None'}</span>
                  </div>
                </div>
                {v.fuel_level < 90 && (
                  <button
                    onClick={() => onRefuelVehicle(v.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Fuel className="w-3 h-3" />
                    Refuel
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Drivers & Maintenance Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <UserCheck className="w-4 h-4 text-indigo-400" />
            Driver Roster & Duty Assignments ({data.drivers.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2">ID</th>
                  <th className="py-2">Driver</th>
                  <th className="py-2">Duty</th>
                  <th className="py-2">Vehicle</th>
                  <th className="py-2">Trip / Status</th>
                </tr>
              </thead>
              <tbody>
                {data.drivers.map((d) => (
                  <tr key={d.id} className="border-b border-slate-800/60">
                    <td className="py-2 font-bold text-indigo-300">{d.id}</td>
                    <td className="py-2 text-white font-medium">{d.name}</td>
                    <td className="py-2 text-slate-300">{d.duty_status}</td>
                    <td className="py-2 text-cyan-300">{d.assigned_vehicle || '—'}</td>
                    <td className="py-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        d.availability === 'Available' ? 'bg-emerald-500/20 text-emerald-300' :
                        d.availability === 'Assigned' ? 'bg-sky-500/20 text-sky-300' :
                        'bg-slate-700 text-slate-300'
                      }`}>
                        {d.availability}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <Wrench className="w-4 h-4 text-amber-400" />
            Maintenance Schedule & Service History
          </h3>
          <div className="space-y-2.5">
            {data.maintenance_logs.map((m) => (
              <div key={m.id} className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">{m.asset_id} ({m.asset_type}) — {m.issue}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Scheduled: {m.scheduled_date} • Last Service: {m.last_service_date}
                  </div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold shrink-0 ${
                  m.status === 'Overdue' ? 'bg-rose-500/20 text-rose-300' :
                  m.status === 'In Progress' ? 'bg-amber-500/20 text-amber-300' :
                  'bg-sky-500/20 text-sky-300'
                }`}>
                  {m.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
