import React, { useEffect, useState } from 'react';
import {
  Anchor,
  BarChart3,
  Box,
  Compass,
  GitBranch,
  LayoutDashboard,
  PlayCircle,
  RotateCcw,
  Ship,
  Sparkles,
  TrainFront,
  Truck,
  Zap,
} from 'lucide-react';
import { api } from './api';
import DashboardView from './components/DashboardView';
import DigitalTwin from './components/DigitalTwin';
import ShipDockAllocationView from './components/ShipDockAllocationView';
import RippleAndWhatIfView from './components/RippleAndWhatIfView';
import FleetView from './components/FleetView';
import ContainersWarehouseView from './components/ContainersWarehouseView';
import DispatchAnalyticsView from './components/DispatchAnalyticsView';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Operations Command', sub: 'Module 1 • KPIs & Stress', icon: LayoutDashboard },
  { id: 'twin', label: 'Interactive Digital Twin', sub: 'Feature A • Live 2D Port', icon: Compass, highlight: true },
  { id: 'ripple', label: 'Ripple & What-If AI', sub: 'Feature B/C • Self-Recovery', icon: GitBranch, highlight: true },
  { id: 'ships', label: 'Ships, Docks & AI Engine', sub: 'Modules 2 & 3 • Weighted', icon: Ship },
  { id: 'fleet', label: 'Fleet, Drivers & Cranes', sub: 'Module 4 • Health Risk', icon: Truck },
  { id: 'cargo', label: 'Containers & Warehouse', sub: 'Modules 5 & 6 • Lifecycle', icon: Box },
  { id: 'analytics', label: 'Dispatch, Alerts & Reports', sub: 'Modules 7 & 8 • Rail/Road', icon: TrainFront },
];

const DEMO_SCENES = [
  { scene: 1, title: 'Scene 1: Port Overview', desc: 'Inspect live KPIs, Port Health & Stress Score.', tab: 'dashboard' },
  { scene: 2, title: 'Scene 2: Ship Arrival & AI Berth', desc: 'Review incoming SH-102/SH-104 weighted dock & resource scoring.', tab: 'ships' },
  { scene: 3, title: 'Scene 3: Cargo & Warehouse', desc: 'Track CONT-1024 lifecycle & WH-03 capacity warning.', tab: 'cargo' },
  { scene: 4, title: 'Scene 4: Simulate Disruption', desc: 'Trigger Crane C-02 failure and trace downstream impact.', tab: 'ripple', action: 'simulate_crane' },
  { scene: 5, title: 'Scene 5: Ripple on Digital Twin', desc: 'View live propagation overlay across Ship, Container, Vehicle & Dispatch.', tab: 'twin' },
  { scene: 6, title: 'Scene 6: Self-Recovery Plan', desc: 'Execute AI recovery to reassign C-03 & stabilize operations.', tab: 'ripple', action: 'recover_crane' },
  { scene: 7, title: 'Scene 7: Updated Twin & Dispatch', desc: 'Verify stabilized Digital Twin & outbound Rail/Road dispatch.', tab: 'twin' },
];

export default function App() {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [activeRipple, setActiveRipple] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [demoMode, setDemoMode] = useState(false);
  const [demoStep, setDemoStep] = useState(0);

  const loadInitial = async () => {
    try {
      setLoading(true);
      const state = await api.getState();
      setData(state);
      setError(null);
    } catch (err) {
      setError('Unable to reach PORTMIND AI backend API at /api. Make sure FastAPI server is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const handleReset = async () => {
    const fresh = await api.resetState();
    setData(fresh);
    setActiveRipple(null);
    setDemoStep(0);
  };

  const handleRegisterShip = async (payload) => {
    const updated = await api.registerShip(payload);
    setData(updated);
    return updated;
  };

  const handleAllocateBundle = async (payload) => {
    const updated = await api.allocateBundle(payload);
    setData(updated);
    return updated;
  };

  const handleAdvanceContainer = async (cid, wh) => {
    const updated = await api.advanceContainer(cid, wh);
    setData(updated);
  };

  const handleRefuelVehicle = async (vid) => {
    const updated = await api.refuelVehicle(vid);
    setData(updated);
  };

  const handleToggleCrane = async (cid) => {
    const updated = await api.toggleCrane(cid);
    setData(updated);
  };

  const handleExecuteDispatch = async (did) => {
    const updated = await api.executeDispatch(did);
    setData(updated);
  };

  const handleResolveAlert = async (aid) => {
    const updated = await api.resolveAlert(aid);
    setData(updated);
  };

  const handleSimulateRipple = async (scenarioType, targetId = null, applyToLive = true) => {
    const res = await api.simulateRipple(scenarioType, targetId, applyToLive);
    setActiveRipple(res.analysis);
    setData(res.state);
    return res;
  };

  const handleRecoverRipple = async (scenarioType, targetId = null) => {
    const res = await api.recoverRipple(scenarioType, targetId);
    setData(res.state);
    setActiveRipple(null);
    return res;
  };

  const runDemoScene = async (index) => {
    setDemoStep(index);
    const scene = DEMO_SCENES[index];
    if (scene.action === 'simulate_crane') {
      await handleSimulateRipple('crane_failure', 'C-02', true);
    } else if (scene.action === 'recover_crane') {
      await handleRecoverRipple('crane_failure', 'C-02');
    }
    setActiveTab(scene.tab);
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-cyan-400 text-sm font-semibold">
        Initializing PORTMIND AI Digital Twin & Intelligence Engine...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md bg-slate-900 border border-rose-500/40 rounded-xl p-6 space-y-3">
          <h2 className="text-lg font-bold text-rose-400">Backend Connection Required</h2>
          <p className="text-xs text-slate-300">{error}</p>
          <button
            onClick={loadInitial}
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const activeAlertsCount = data.alerts.filter((a) => !a.resolved).length;
  const stress = data.kpis.port_stress_score;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-slate-900/90 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-4 border-b border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-950/50">
              <Anchor className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight text-white">PORTMIND AI</h1>
              <p className="text-[10px] text-cyan-400 font-semibold uppercase tracking-wider">
                Self-Recovering Port Twin
              </p>
            </div>
          </div>

          <nav className="p-3 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 transition cursor-pointer border ${
                    isActive
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-white'
                      : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : item.highlight ? 'text-amber-400' : 'text-slate-400'}`} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate flex items-center gap-1.5">
                      {item.label}
                      {item.highlight && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">★</span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">{item.sub}</div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2.5 hidden lg:block">
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Port Health</span>
              <span className="font-bold text-emerald-400">{data.kpis.port_health_score}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Stress Score</span>
              <span className={`font-bold ${stress > 60 ? 'text-rose-400' : stress > 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {stress} / 100
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Active Alerts</span>
              <span className="font-bold text-amber-300">{activeAlertsCount}</span>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo State
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Command Bar */}
        <header className="bg-slate-900/60 border-b border-slate-800 px-5 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 backdrop-blur-md">
          <div>
            <div className="text-sm font-bold text-white">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </div>
            <div className="text-[11px] text-slate-400">
              Predict Disruptions • Optimize Resources • Recover Operations
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className={`px-3 py-1.5 rounded-lg border text-xs font-bold ${
              stress > 60 ? 'bg-rose-500/15 border-rose-500/40 text-rose-300' :
              stress > 30 ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' :
              'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            }`}>
              Stress: {stress}/100 ({data.kpis.stress_band})
            </div>

            <button
              onClick={() => setDemoMode((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition ${
                demoMode
                  ? 'bg-cyan-600 border-cyan-400 text-white'
                  : 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/25'
              }`}
            >
              <PlayCircle className="w-4 h-4" />
              {demoMode ? 'Hide Judge Tour' : '7-Scene Judge Demo Tour'}
            </button>
          </div>
        </header>

        {/* Judge Guided Demo Story Stepper */}
        {demoMode && (
          <div className="bg-cyan-950/35 border-b border-cyan-500/30 px-5 py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Guided Demonstration Narrative (Click any scene to execute live)
              </div>
              <div className="text-[11px] text-slate-300">{DEMO_SCENES[demoStep]?.desc}</div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_SCENES.map((sc, idx) => (
                <button
                  key={sc.scene}
                  onClick={() => runDemoScene(idx)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition border ${
                    demoStep === idx
                      ? 'bg-cyan-600 border-cyan-400 text-white'
                      : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-cyan-500/50'
                  }`}
                >
                  {sc.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active View Content */}
        <div className="p-5 flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              data={data}
              onNavigate={setActiveTab}
              onSimulateCraneFailure={async () => {
                await handleSimulateRipple('crane_failure', 'C-02', true);
                setActiveTab('ripple');
              }}
            />
          )}

          {activeTab === 'twin' && (
            <DigitalTwin
              data={data}
              activeRipple={activeRipple}
              onToggleCrane={handleToggleCrane}
              onRefuelVehicle={handleRefuelVehicle}
              onExecuteDispatch={handleExecuteDispatch}
              onTriggerRipple={async (scen, target) => {
                await handleSimulateRipple(scen, target, true);
                setActiveTab('ripple');
              }}
              onNavigateModule={setActiveTab}
            />
          )}

          {activeTab === 'ripple' && (
            <RippleAndWhatIfView
              data={data}
              activeRipple={activeRipple}
              onSimulateRipple={handleSimulateRipple}
              onRecoverRipple={handleRecoverRipple}
              onRunWhatIf={(params) => api.runWhatIf(params)}
              onResetState={handleReset}
            />
          )}

          {activeTab === 'ships' && (
            <ShipDockAllocationView
              data={data}
              onRegisterShip={handleRegisterShip}
              onAllocateBundle={handleAllocateBundle}
            />
          )}

          {activeTab === 'fleet' && (
            <FleetView
              data={data}
              onRefuelVehicle={handleRefuelVehicle}
              onToggleCrane={handleToggleCrane}
            />
          )}

          {activeTab === 'cargo' && (
            <ContainersWarehouseView
              data={data}
              onAdvanceContainer={handleAdvanceContainer}
            />
          )}

          {activeTab === 'analytics' && (
            <DispatchAnalyticsView
              data={data}
              onExecuteDispatch={handleExecuteDispatch}
              onResolveAlert={handleResolveAlert}
            />
          )}
        </div>
      </main>
    </div>
  );
}
