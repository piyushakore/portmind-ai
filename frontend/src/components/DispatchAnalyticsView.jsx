import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  TrainFront,
  Truck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function DispatchAnalyticsView({ data, onExecuteDispatch, onResolveAlert }) {
  if (!data) return null;

  const { kpis, dispatch_info, alerts } = data;

  const utilizationChart = [
    { name: 'Dock Occupancy', value: kpis.dock_occupancy_pct },
    { name: 'Crane Utilization', value: kpis.crane_utilization_pct },
    { name: 'Fleet Availability', value: kpis.fleet_availability_pct },
    { name: 'Warehouse Fill', value: kpis.warehouse_utilization },
    { name: 'Port Health', value: kpis.port_health_score },
  ];

  const warehouseChart = data.warehouses_enriched.map((w) => ({
    name: w.id,
    Occupied: w.occupied,
    Available: w.available_space,
  }));

  const downloadReport = () => {
    const lines = [
      'PORTMIND AI — DAILY OPERATIONAL SUMMARY REPORT',
      `Generated: ${new Date().toLocaleString()}`,
      `Port Health Score: ${kpis.port_health_score}% | Port Stress Score: ${kpis.port_stress_score}/100 (${kpis.stress_band})`,
      '',
      '--- KEY PERFORMANCE INDICATORS ---',
      `Ship Turnaround Time: ${kpis.ship_turnaround_hours} hrs`,
      `Dock Occupancy: ${kpis.dock_occupancy_pct}%`,
      `Fleet Availability: ${kpis.fleet_availability_pct}%`,
      `Crane Utilization: ${kpis.crane_utilization_pct}%`,
      `Container Waiting Time: ${kpis.container_waiting_mins} mins`,
      `Fuel Consumption: ${kpis.fuel_consumption_lph} L/hr`,
      '',
      '--- ACTIVE SHIPS ---',
      ...data.ships.map((s) => `${s.id} (${s.name}): ${s.status} | Dock: ${s.assigned_dock || 'Pending'} | Cargo: ${s.cargo_quantity} | Priority: ${s.priority}`),
      '',
      '--- WAREHOUSE STATUS ---',
      ...data.warehouses_enriched.map((w) => `${w.id}: ${w.occupied}/${w.capacity} (${w.occupancy_pct}%) - ${w.status}`),
      '',
      '--- DISPATCH SCHEDULE ---',
      ...data.dispatches.map((d) => `${d.id} [${d.mode}]: ${d.container_ids} | Gate: ${d.gate_pass_status} | Status: ${d.delivery_status}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PORTMIND_Operational_Report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* MODULE 7: Rail & Road Dispatch */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrainFront className="w-5 h-5 text-violet-400" />
              Rail & Road Dispatch Planning
            </h2>
            <p className="text-xs text-slate-400">
              AI-sequenced outbound dispatch batches checking ready containers, vehicle availability, warehouse clearance, and priority.
            </p>
          </div>
          <span className="text-xs px-3 py-1 rounded-lg bg-violet-500/15 border border-violet-500/30 text-violet-300 font-semibold">
            Ready Containers: {dispatch_info.ready_container_count}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dispatch_info.dispatches.map((dp) => (
            <div key={dp.id} className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white flex items-center gap-1.5">
                    {dp.mode === 'Rail' ? <TrainFront className="w-4 h-4 text-violet-400" /> : <Truck className="w-4 h-4 text-sky-400" />}
                    {dp.id} ({dp.mode})
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    dp.delivery_status === 'Dispatched' ? 'bg-emerald-500/20 text-emerald-300' :
                    dp.delivery_status === 'Delayed' ? 'bg-rose-500/20 text-rose-300' :
                    'bg-violet-500/20 text-violet-300'
                  }`}>
                    {dp.delivery_status}
                  </span>
                </div>
                <div className="text-xs text-slate-300 font-medium">{dp.route_name}</div>
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div>Containers: <strong className="text-cyan-300">{dp.container_ids}</strong></div>
                  <div>Source WH: <strong className="text-slate-200">{dp.warehouse_id}</strong> • ETA: <strong className="text-slate-200">{dp.scheduled_time}</strong></div>
                  <div>Vehicle: <strong className="text-sky-300">{dp.recommended_vehicle}</strong> • Gate Pass: <strong className="text-amber-300">{dp.gate_pass_status}</strong></div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
                  {dp.explainability}
                </div>
              </div>

              {dp.delivery_status !== 'Dispatched' ? (
                <button
                  onClick={() => onExecuteDispatch(dp.id)}
                  className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer transition"
                >
                  Approve Gate-Pass & Dispatch Batch
                </button>
              ) : (
                <div className="text-center py-1.5 text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Dispatched & Warehouse Released
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* MODULE 8: Alerts, Analytics & Operational Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-cyan-400" />
            Port Resource Utilization & Health Analytics (%)
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={utilizationChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Bar dataKey="value" name="Percentage %" fill="#22d3ee" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            Warehouse Occupancy vs. Available Slots (TEU)
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={warehouseChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Occupied" stackId="a" fill="#f59e0b" />
                <Bar dataKey="Available" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Alerts & Report Export */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            System Alerts Log & Operational Summary Report
          </h3>
          <button
            onClick={downloadReport}
            className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Daily Summary Report (.TXT)
          </button>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {alerts.map((a) => (
            <div
              key={a.id}
              className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${
                a.resolved ? 'bg-slate-950/40 border-slate-800/60 opacity-60' : 'bg-slate-950/85 border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    a.severity === 'Critical' ? 'bg-rose-500/20 text-rose-300' :
                    a.severity === 'Warning' ? 'bg-amber-500/20 text-amber-300' :
                    'bg-cyan-500/20 text-cyan-300'
                  }`}>
                    {a.severity}
                  </span>
                  <span className="text-xs font-bold text-white">{a.title}</span>
                  <span className="text-[10px] text-slate-500">{a.timestamp} • {a.module}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{a.message}</p>
              </div>
              {!a.resolved ? (
                <button
                  onClick={() => onResolveAlert(a.id)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white text-[11px] font-semibold cursor-pointer shrink-0"
                >
                  Acknowledge
                </button>
              ) : (
                <span className="text-[11px] text-emerald-400 shrink-0">Resolved</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
