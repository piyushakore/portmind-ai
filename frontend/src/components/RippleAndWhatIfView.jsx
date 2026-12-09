import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Zap,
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

const SCENARIOS = [
  { id: 'crane_failure', title: 'Crane C-02 Unavailable', target: 'C-02', desc: 'Simulates mechanical fault on STS Crane C-02 serving Berth D-01 / SH-101' },
  { id: 'warehouse_congestion', title: 'Warehouse WH-03 Saturated', target: 'WH-03', desc: 'WH-03 reaches 100% capacity, blocking Yard C & Hazmat dispatches' },
  { id: 'vehicle_shortage', title: 'Fleet Shortage (V-01 & V-03 Down)', target: null, desc: 'Removes 2 haulage tractors from berth apron shuttle loop' },
  { id: 'sudden_arrival', title: 'Sudden Ship Arrival (SH-105)', target: null, desc: 'Unscheduled 520 TEU high-priority vessel enters approach channel' },
  { id: 'ship_delay', title: 'Ship Delay (SH-102 +120m)', target: 'SH-102', desc: 'Incoming vessel delayed, causing berth window collision' },
];

export default function RippleAndWhatIfView({
  data,
  activeRipple,
  onSimulateRipple,
  onRecoverRipple,
  onRunWhatIf,
  onResetState,
}) {
  const [selectedScenario, setSelectedScenario] = useState('crane_failure');
  const [busy, setBusy] = useState(false);
  const [recoveredBanner, setRecoveredBanner] = useState(false);

  // What-if simulator state
  const [whatIfParams, setWhatIfParams] = useState({
    cranes_down: 1,
    extra_ships: 2,
    vehicle_shortage_pct: 25,
    warehouse_surge_pct: 15,
    ship_delay_mins: 60,
  });
  const [whatIfResult, setWhatIfResult] = useState(null);

  if (!data) return null;

  const handleSimulate = async (scen = selectedScenario) => {
    setBusy(true);
    setRecoveredBanner(false);
    const meta = SCENARIOS.find((s) => s.id === scen);
    try {
      await onSimulateRipple(scen, meta?.target || null, true);
    } finally {
      setBusy(false);
    }
  };

  const handleRecover = async () => {
    const scen = activeRipple?.scenario_type || selectedScenario;
    const meta = SCENARIOS.find((s) => s.id === scen);
    setBusy(true);
    try {
      await onRecoverRipple(scen, meta?.target || null);
      setRecoveredBanner(true);
    } finally {
      setBusy(false);
    }
  };

  const handleWhatIf = async () => {
    setBusy(true);
    try {
      const res = await onRunWhatIf(whatIfParams);
      setWhatIfResult(res);
    } finally {
      setBusy(false);
    }
  };

  const comparisonChartData = activeRipple
    ? [
        {
          metric: 'Port Stress (0-100)',
          Baseline: activeRipple.comparison.baseline.port_stress_score,
          Disrupted: activeRipple.comparison.disrupted.port_stress_score,
          Recovered: activeRipple.comparison.recovered.port_stress_score,
        },
        {
          metric: 'Container Wait (min)',
          Baseline: activeRipple.comparison.baseline.container_waiting_mins,
          Disrupted: activeRipple.comparison.disrupted.container_waiting_mins,
          Recovered: activeRipple.comparison.recovered.container_waiting_mins,
        },
        {
          metric: 'Turnaround (hrs × 5)',
          Baseline: Math.round(activeRipple.comparison.baseline.ship_turnaround_hours * 5),
          Disrupted: Math.round(activeRipple.comparison.disrupted.ship_turnaround_hours * 5),
          Recovered: Math.round(activeRipple.comparison.recovered.ship_turnaround_hours * 5),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* STANDOUT FEATURE B: Ripple Effect Intelligence Engine */}
      <div className="bg-slate-900/80 border border-rose-500/30 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-bold mb-1.5">
              <Zap className="w-3.5 h-3.5" />
              CORE INNOVATION — SELF-RECOVERING INTELLIGENCE
            </div>
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-cyan-400" />
              Ripple Effect Intelligence Engine
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Traces downstream operational cascades (Crane → Ship → Containers → Vehicles → Warehouse → Dispatch) and executes AI recovery plans across the live Digital Twin.
            </p>
          </div>
          <button
            onClick={onResetState}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Baseline
          </button>
        </div>

        {/* Step 1: Trigger Disruption */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {SCENARIOS.map((s) => {
            const active = selectedScenario === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSelectedScenario(s.id)}
                className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                  active
                    ? 'bg-rose-500/15 border-rose-500/60 text-white'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold">{s.title}</div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">{s.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => handleSimulate(selectedScenario)}
            disabled={busy}
            className="px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg shadow-rose-950/50"
          >
            <AlertOctagon className="w-4 h-4" />
            Step 1–3: Simulate Disruption & Trace Ripple Effect
          </button>

          {activeRipple && (
            <button
              onClick={handleRecover}
              disabled={busy}
              className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/50"
            >
              <ShieldCheck className="w-4 h-4" />
              Step 4–5: Execute Self-Recovering Plan
            </button>
          )}
        </div>

        {recoveredBanner && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Recovery Executed!</strong> Live database, KPIs, alerts, and Interactive Digital Twin have been updated with the AI-recommended recovery assignments.
            </span>
          </div>
        )}

        {/* Active Ripple Output */}
        {activeRipple && (
          <div className="space-y-4 pt-2 border-t border-slate-800">
            {/* Step 2: Visual Cascade Chain */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Ripple Propagation Chain — {activeRipple.trigger_label}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {activeRipple.ripple_nodes.map((node, idx) => (
                  <React.Fragment key={node.id}>
                    <div className="px-3 py-2.5 rounded-xl bg-slate-950 border border-rose-500/40 min-w-[140px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase font-bold text-rose-400">{node.type}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold">{node.status}</span>
                      </div>
                      <div className="text-xs font-bold text-white mt-1">{node.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{node.impact}</div>
                    </div>
                    {idx < activeRipple.ripple_nodes.length - 1 && (
                      <ArrowRight className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Step 3 & 4: Impact Table + AI Recovery Plan */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                  Affected Operations Matrix
                </h4>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-1.5 pr-2">Component</th>
                      <th className="py-1.5 pr-2">Impact</th>
                      <th className="py-1.5 text-right">Severity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeRipple.affected_table.map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-800/60 last:border-0">
                        <td className="py-2 pr-2 font-semibold text-white">{row.component}</td>
                        <td className="py-2 pr-2 text-slate-300">{row.impact}</td>
                        <td className="py-2 text-right">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            row.severity === 'Critical' ? 'bg-rose-500/20 text-rose-300' :
                            row.severity === 'High' ? 'bg-amber-500/20 text-amber-300' :
                            'bg-sky-500/20 text-sky-300'
                          }`}>
                            {row.severity}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-950/80 border border-emerald-500/30 rounded-xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-3">
                  AI Self-Recovery Recommendations (Explainable)
                </h4>
                <div className="space-y-2.5">
                  {activeRipple.recovery_steps.map((step, i) => (
                    <div key={i} className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{step.action}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">
                          Score {step.score}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">Why: {step.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 5: Before vs Disrupted vs Recovered Comparison */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                Before Disruption vs. Unmitigated Cascade vs. AI Recovery
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                    <span className="text-slate-400">Baseline Stress Score</span>
                    <span className="font-bold text-slate-200">{activeRipple.comparison.baseline.port_stress_score}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/30 flex justify-between">
                    <span className="text-rose-300">Disrupted Stress (No Recovery)</span>
                    <span className="font-bold text-rose-400">{activeRipple.comparison.disrupted.port_stress_score}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 flex justify-between">
                    <span className="text-emerald-300">Recovered Stress (With AI)</span>
                    <span className="font-bold text-emerald-400">{activeRipple.comparison.recovered.port_stress_score}</span>
                  </div>
                </div>
                <div className="lg:col-span-2 h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="Baseline" fill="#64748b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Disrupted" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Recovered" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STANDOUT FEATURE C: What-If Scenario Simulator */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-violet-400" />
              What-If Scenario Sandbox Simulator
            </h3>
            <p className="text-xs text-slate-400">
              Stress-test multi-factor operational shocks safely without mutating live operations, comparing unmitigated impact vs. AI mitigation.
            </p>
          </div>
          <button
            onClick={handleWhatIf}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Run What-If Simulation
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {[
            { key: 'cranes_down', label: 'Cranes Unavailable', min: 0, max: 3, suffix: '' },
            { key: 'extra_ships', label: 'Extra Peak Ships', min: 0, max: 5, suffix: '' },
            { key: 'vehicle_shortage_pct', label: 'Vehicle Shortage', min: 0, max: 60, suffix: '%' },
            { key: 'warehouse_surge_pct', label: 'Warehouse Surge', min: 0, max: 30, suffix: '%' },
            { key: 'ship_delay_mins', label: 'Incoming Ship Delay', min: 0, max: 240, suffix: 'm' },
          ].map((ctrl) => (
            <div key={ctrl.key} className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
              <div className="flex justify-between text-slate-300 font-semibold mb-2">
                <span>{ctrl.label}</span>
                <span className="text-violet-300">{whatIfParams[ctrl.key]}{ctrl.suffix}</span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={whatIfParams[ctrl.key]}
                onChange={(e) => setWhatIfParams({ ...whatIfParams, [ctrl.key]: Number(e.target.value) })}
                className="w-full accent-violet-500 cursor-pointer"
              />
            </div>
          ))}
        </div>

        {whatIfResult && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="overflow-x-auto bg-slate-950/80 border border-slate-800 rounded-xl p-3.5">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-1.5">KPI</th>
                    <th className="py-1.5">Current</th>
                    <th className="py-1.5 text-rose-300">Simulated Shock</th>
                    <th className="py-1.5 text-emerald-300">With AI Mitigation</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-800/60">
                    <td className="py-2 font-medium text-white">Port Stress Score</td>
                    <td className="py-2 text-slate-300">{whatIfResult.current.port_stress_score}</td>
                    <td className="py-2 font-bold text-rose-400">{whatIfResult.simulated.port_stress_score}</td>
                    <td className="py-2 font-bold text-emerald-400">{whatIfResult.ai_mitigated.port_stress_score}</td>
                  </tr>
                  <tr className="border-b border-slate-800/60">
                    <td className="py-2 font-medium text-white">Ship Turnaround</td>
                    <td className="py-2 text-slate-300">{whatIfResult.current.ship_turnaround_hours} hrs</td>
                    <td className="py-2 font-bold text-rose-400">{whatIfResult.simulated.ship_turnaround_hours} hrs</td>
                    <td className="py-2 font-bold text-emerald-400">{whatIfResult.ai_mitigated.ship_turnaround_hours} hrs</td>
                  </tr>
                  <tr className="border-b border-slate-800/60">
                    <td className="py-2 font-medium text-white">Container Wait</td>
                    <td className="py-2 text-slate-300">{whatIfResult.current.container_waiting_mins} min</td>
                    <td className="py-2 font-bold text-rose-400">{whatIfResult.simulated.container_waiting_mins} min</td>
                    <td className="py-2 font-bold text-emerald-400">{whatIfResult.ai_mitigated.container_waiting_mins} min</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-white">Warehouse Load</td>
                    <td className="py-2 text-slate-300">{whatIfResult.current.warehouse_utilization}%</td>
                    <td className="py-2 font-bold text-rose-400">{whatIfResult.simulated.warehouse_utilization}%</td>
                    <td className="py-2 font-bold text-emerald-400">{whatIfResult.ai_mitigated.warehouse_utilization}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                <Activity className="w-4 h-4" />
                Recommended Pre-Emptive Mitigation Strategy
              </div>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {whatIfResult.mitigation_actions.map((m, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
