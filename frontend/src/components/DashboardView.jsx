import React from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Anchor,
  Box,
  Clock,
  Cpu,
  Flame,
  Fuel,
  HeartPulse,
  Ship,
  TrendingUp,
  Truck,
  UserCheck,
  Warehouse,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function DashboardView({ data, onNavigate, onSimulateCraneFailure }) {
  if (!data) return null;
  const { kpis, predictive, alerts } = data;

  const getStressMeta = (score) => {
    if (score <= 30) return { color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30', bar: 'bg-emerald-400' };
    if (score <= 60) return { color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/30', bar: 'bg-amber-400' };
    if (score <= 80) return { color: 'text-orange-400', bg: 'bg-orange-500/15 border-orange-500/30', bar: 'bg-orange-500' };
    return { color: 'text-rose-400', bg: 'bg-rose-500/20 border-rose-500/40', bar: 'bg-rose-500' };
  };

  const stressMeta = getStressMeta(kpis.port_stress_score);
  const activeAlerts = alerts.filter((a) => !a.resolved);

  const statTiles = [
    { label: 'Incoming Ships', value: kpis.incoming_ships, sub: `${kpis.docked_ships} currently docked`, icon: Ship, color: 'text-cyan-400' },
    { label: 'Available / Occupied Docks', value: `${kpis.available_docks} / ${kpis.occupied_docks}`, sub: `${kpis.maintenance_docks} under maintenance`, icon: Anchor, color: 'text-emerald-400' },
    { label: 'Active / Idle Cranes', value: `${kpis.active_cranes} / ${kpis.idle_cranes}`, sub: `${kpis.offline_cranes} offline`, icon: Cpu, color: 'text-amber-400' },
    { label: 'Available Vehicles', value: `${kpis.available_vehicles} / ${kpis.total_vehicles}`, sub: `${kpis.fleet_availability_pct}% operational fleet`, icon: Truck, color: 'text-sky-400' },
    { label: 'Available Drivers', value: `${kpis.available_drivers} / ${kpis.total_drivers}`, sub: 'Certified & on-duty', icon: UserCheck, color: 'text-indigo-400' },
    { label: 'Waiting Containers', value: kpis.waiting_containers, sub: `${kpis.total_containers} tracked total`, icon: Box, color: 'text-violet-400' },
    { label: 'Warehouse Capacity', value: `${kpis.warehouse_utilization}%`, sub: `${kpis.warehouse_occupied} / ${kpis.warehouse_capacity} TEU`, icon: Warehouse, color: kpis.warehouse_utilization > 80 ? 'text-rose-400' : 'text-emerald-400' },
    { label: 'Delayed Shipments', value: kpis.delayed_shipments, sub: `${kpis.delayed_ships} delayed vessel(s)`, icon: AlertOctagon, color: kpis.delayed_shipments > 0 ? 'text-rose-400' : 'text-emerald-400' },
  ];

  const kpiCards = [
    { label: 'Ship Turnaround Time', value: `${kpis.ship_turnaround_hours} hrs`, desc: 'Est. time to complete vessel ops', icon: Clock },
    { label: 'Dock Occupancy', value: `${kpis.dock_occupancy_pct}%`, desc: 'Percentage of usable berths occupied', icon: Anchor },
    { label: 'Fleet Availability', value: `${kpis.fleet_availability_pct}%`, desc: 'Operational transport vehicles', icon: Truck },
    { label: 'Crane Utilization', value: `${kpis.crane_utilization_pct}%`, desc: 'Active crane load efficiency', icon: Activity },
    { label: 'Container Waiting Time', value: `${kpis.container_waiting_mins} min`, desc: 'Avg yard dwell before dispatch', icon: Box },
    { label: 'Fuel Consumption', value: `${kpis.fuel_consumption_lph} L/hr`, desc: 'Estimated fleet burn rate', icon: Fuel },
  ];

  return (
    <div className="space-y-5">
      {/* Top Hero Strip: Port Health + Port Stress Score + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className={`rounded-xl border p-4 ${stressMeta.bg} flex flex-col justify-between`}>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4" />
                Port Stress Score (0–100)
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className={`text-4xl font-black ${stressMeta.color}`}>{kpis.port_stress_score}</span>
                <span className={`text-sm font-semibold ${stressMeta.color}`}>{kpis.stress_band}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-400">Port Health Score</div>
              <div className="text-xl font-bold text-white flex items-center justify-end gap-1">
                <HeartPulse className="w-4 h-4 text-emerald-400" />
                {kpis.port_health_score}%
              </div>
            </div>
          </div>
          <div className="mt-3">
            <div className="w-full h-2.5 bg-slate-900/80 rounded-full overflow-hidden">
              <div className={`h-full transition-all duration-500 ${stressMeta.bar}`} style={{ width: `${kpis.port_stress_score}%` }} />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 mt-1.5">
              <span>0–30 Normal</span>
              <span>31–60 Moderate</span>
              <span>61–80 High</span>
              <span>81–100 Critical</span>
            </div>
          </div>
        </div>

        {/* Predictive Stress Curve */}
        <div className="lg:col-span-2 bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                Predictive Intelligence — 5-Hour Port Stress Trajectory
              </h3>
              <p className="text-[11px] text-slate-400">Unmitigated congestion risk vs. AI-recommended resource & dispatch optimization</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('twin')}
                className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-semibold cursor-pointer transition"
              >
                Open Digital Twin
              </button>
              <button
                onClick={onSimulateCraneFailure}
                className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer transition flex items-center gap-1"
              >
                <Zap className="w-3.5 h-3.5" />
                Test Ripple Engine
              </button>
            </div>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={predictive.trend}>
                <defs>
                  <linearGradient id="stressFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="aiFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px', borderRadius: '8px' }}
                />
                <Area type="monotone" dataKey="projected_stress" name="Projected Stress (No Action)" stroke="#f43f5e" fill="url(#stressFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="with_ai_recovery" name="With PORTMIND AI Optimization" stroke="#22d3ee" fill="url(#aiFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 8 Live Command Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statTiles.map((t) => {
          const Icon = t.icon;
          return (
            <div key={t.label} className="bg-slate-900/75 border border-slate-800 rounded-xl p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.label}</span>
                <Icon className={`w-4 h-4 ${t.color}`} />
              </div>
              <div className="text-2xl font-bold text-white mt-1.5">{t.value}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{t.sub}</div>
            </div>
          );
        })}
      </div>

      {/* 6 Important Operational KPIs */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Core Port Operational KPIs</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {kpiCards.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-slate-900/60 border border-slate-800/90 rounded-xl p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <div className="text-xs text-slate-400">{k.label}</div>
                  <div className="text-lg font-bold text-white">{k.value}</div>
                  <div className="text-[11px] text-slate-500">{k.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Split: Predictive Forecasts + Active Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Predictive Risk Forecast (Rule + Trend Engine)</h3>
            <span className="text-[11px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">Explainable</span>
          </div>
          <div className="space-y-2.5">
            {predictive.forecasts.map((f) => (
              <div key={f.id} className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/90 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-100">{f.category}</span>
                    <span className="text-[10px] text-slate-400">({f.horizon})</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{f.detail}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                    f.severity === 'Critical' ? 'bg-rose-500/20 text-rose-300' :
                    f.severity === 'High' || f.severity === 'Warning' ? 'bg-amber-500/20 text-amber-300' :
                    'bg-emerald-500/20 text-emerald-300'
                  }`}>
                    {f.metric}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Live Operational Alerts ({activeAlerts.length})
            </h3>
            <button
              onClick={() => onNavigate('analytics')}
              className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              View All & Reports →
            </button>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {activeAlerts.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center">All operational alerts resolved.</div>
            ) : (
              activeAlerts.map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${
                        a.severity === 'Critical' ? 'bg-rose-500' : a.severity === 'Warning' ? 'bg-amber-400' : 'bg-cyan-400'
                      }`} />
                      <span className="text-xs font-bold text-slate-100">{a.title}</span>
                      <span className="text-[10px] text-slate-500">{a.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{a.message}</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">{a.module}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
