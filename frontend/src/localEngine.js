// Browser-side standalone mirror of backend/database.py + backend/engine.py
// Automatically activates when hosted statically (e.g. GitHub Pages) without a Python server.

const STORAGE_KEY = 'portmind_ai_state_v1';

function createInitialState() {
  return {
    docks: [
      { id: 'D-01', name: 'North Deepwater Berth', status: 'Occupied', max_capacity: 650, crane_ids: 'C-01,C-02', current_ship_id: 'SH-101', x: 120, y: 90 },
      { id: 'D-02', name: 'Central Container Quay', status: 'Available', max_capacity: 550, crane_ids: 'C-03', current_ship_id: null, x: 310, y: 90 },
      { id: 'D-03', name: 'East Reefer Terminal', status: 'Available', max_capacity: 400, crane_ids: 'C-04', current_ship_id: null, x: 500, y: 90 },
      { id: 'D-04', name: 'South Bulk & Auxiliary', status: 'Under Maintenance', max_capacity: 350, crane_ids: '', current_ship_id: null, x: 690, y: 90 },
    ],
    ships: [
      { id: 'SH-101', name: 'MV Pacific Horizon', eta: 'Docked (08:30)', cargo_quantity: 500, cargo_type: 'Mixed & Reefer', priority: 'High', status: 'Docked', assigned_dock: 'D-01', turnaround_hours: 14.5, delay_minutes: 0 },
      { id: 'SH-102', name: 'MV Atlas Meridian', eta: 'Today 15:10', cargo_quantity: 300, cargo_type: 'Standard Containers', priority: 'Medium', status: 'Incoming', assigned_dock: null, turnaround_hours: 10.0, delay_minutes: 0 },
      { id: 'SH-103', name: 'MV Nordic Star', eta: 'Today 16:45', cargo_quantity: 200, cargo_type: 'Industrial & Bulk', priority: 'Low', status: 'Incoming', assigned_dock: null, turnaround_hours: 8.5, delay_minutes: 15 },
      { id: 'SH-104', name: 'MV Orion Voyager', eta: 'Today 18:20', cargo_quantity: 420, cargo_type: 'Pharma Reefer', priority: 'High', status: 'Incoming', assigned_dock: null, turnaround_hours: 12.0, delay_minutes: 0 },
    ],
    cranes: [
      { id: 'C-01', name: 'STS Gantry Alpha', crane_type: 'Ship-to-Shore', health: 92, status: 'Active', assigned_dock: 'D-01', assigned_ship: 'SH-101', workload: 72, distance_score: 40, hours_since_service: 110, cargo_compatibility: 'Standard,Reefer,Hazmat' },
      { id: 'C-02', name: 'STS Gantry Bravo', crane_type: 'Ship-to-Shore', health: 86, status: 'Active', assigned_dock: 'D-01', assigned_ship: 'SH-101', workload: 68, distance_score: 55, hours_since_service: 290, cargo_compatibility: 'Standard,Reefer' },
      { id: 'C-03', name: 'STS Gantry Charlie', crane_type: 'Ship-to-Shore', health: 95, status: 'Idle', assigned_dock: 'D-02', assigned_ship: null, workload: 15, distance_score: 75, hours_since_service: 80, cargo_compatibility: 'Standard,Reefer,Hazmat' },
      { id: 'C-04', name: 'RTG Reefer Crane', crane_type: 'Yard & Quay Gantry', health: 78, status: 'Idle', assigned_dock: 'D-03', assigned_ship: null, workload: 25, distance_score: 130, hours_since_service: 340, cargo_compatibility: 'Standard,Reefer,Industrial' },
    ],
    vehicles: [
      { id: 'V-01', vehicle_type: 'Heavy Terminal Tractor', fuel_level: 84, health: 91, location: 'Berth D-01', availability: 'Assigned', assigned_container: 'CONT-1021', assigned_driver: 'DR-01', distance_meters: 60, workload: 65, hours_since_service: 140 },
      { id: 'V-02', vehicle_type: 'Straddle Carrier', fuel_level: 76, health: 88, location: 'Yard A', availability: 'Available', assigned_container: null, assigned_driver: 'DR-02', distance_meters: 140, workload: 20, hours_since_service: 180 },
      { id: 'V-03', vehicle_type: 'Reefer Haulage Truck', fuel_level: 28, health: 72, location: 'Warehouse WH-01', availability: 'Available', assigned_container: null, assigned_driver: null, distance_meters: 220, workload: 30, hours_since_service: 310 },
      { id: 'V-04', vehicle_type: 'AGV Autonomous Carrier', fuel_level: 91, health: 96, location: 'Staging Zone', availability: 'Available', assigned_container: null, assigned_driver: 'DR-03', distance_meters: 95, workload: 10, hours_since_service: 60 },
      { id: 'V-05', vehicle_type: 'Heavy Terminal Tractor', fuel_level: 88, health: 94, location: 'Yard B', availability: 'Assigned', assigned_container: 'CONT-1024', assigned_driver: 'DR-04', distance_meters: 80, workload: 55, hours_since_service: 95 },
      { id: 'V-06', vehicle_type: 'Flatbed Rail Shuttle', fuel_level: 64, health: 61, location: 'Repair Bay', availability: 'Maintenance', assigned_container: null, assigned_driver: null, distance_meters: 400, workload: 0, hours_since_service: 460 },
    ],
    drivers: [
      { id: 'DR-01', name: 'Rohan Kulkarni', duty_status: 'On Duty', assigned_vehicle: 'V-01', current_trip: 'Berth D-01 -> WH-01', availability: 'Assigned', compatibility: 'Heavy Terminal Tractor,Straddle Carrier' },
      { id: 'DR-02', name: 'Maya Nair', duty_status: 'On Duty', assigned_vehicle: 'V-02', current_trip: 'Standby Yard A', availability: 'Available', compatibility: 'Straddle Carrier,Reefer Haulage Truck' },
      { id: 'DR-03', name: 'Vikram Singh', duty_status: 'On Duty', assigned_vehicle: 'V-04', current_trip: 'Standby Staging', availability: 'Available', compatibility: 'AGV Autonomous Carrier,Heavy Terminal Tractor' },
      { id: 'DR-04', name: 'Elena Rostova', duty_status: 'On Duty', assigned_vehicle: 'V-05', current_trip: 'Yard B -> WH-02', availability: 'Assigned', compatibility: 'Heavy Terminal Tractor,Reefer Haulage Truck' },
      { id: 'DR-05', name: 'Arjun Mehta', duty_status: 'On Duty', assigned_vehicle: null, current_trip: 'Standby Gate', availability: 'Available', compatibility: 'Heavy Terminal Tractor,Reefer Haulage Truck,Flatbed Rail Shuttle' },
      { id: 'DR-06', name: "Liam O'Connor", duty_status: 'Off Duty', assigned_vehicle: null, current_trip: 'Rest Period', availability: 'Unavailable', compatibility: 'Heavy Terminal Tractor' },
    ],
    warehouses: [
      { id: 'WH-01', name: 'Warehouse 01 (General Cargo)', yard_zone: 'Yard A', capacity: 1000, occupied: 850, sensitive_support: 1, avg_temp: 18.2 },
      { id: 'WH-02', name: 'Warehouse 02 (Cold & Reefer)', yard_zone: 'Yard B', capacity: 800, occupied: 400, sensitive_support: 1, avg_temp: -18.5 },
      { id: 'WH-03', name: 'Warehouse 03 (High-Density Hazmat/Bulk)', yard_zone: 'Yard C', capacity: 600, occupied: 570, sensitive_support: 1, avg_temp: 12.0 },
    ],
    containers: [
      { id: 'CONT-1024', bol_number: 'BOL-99421', booking_number: 'BK-7710', container_type: 'Reefer', priority: 'High', location: 'Yard B', assigned_ship: 'SH-101', assigned_vehicle: 'V-05', destination_warehouse: 'WH-02', status: 'IN TRANSIT', eta_delivery: '15:40', temperature_c: -18.4, condition_status: 'Nominal (-18.4°C)', delayed: 0 },
      { id: 'CONT-1021', bol_number: 'BOL-99418', booking_number: 'BK-7704', container_type: 'Standard', priority: 'High', location: 'Berth D-01', assigned_ship: 'SH-101', assigned_vehicle: 'V-01', destination_warehouse: 'WH-01', status: 'LOADING SLOT', eta_delivery: '16:05', temperature_c: 21.0, condition_status: 'Normal', delayed: 0 },
      { id: 'CONT-1025', bol_number: 'BOL-99425', booking_number: 'BK-7712', container_type: 'Reefer', priority: 'High', location: 'Berth D-01', assigned_ship: 'SH-101', assigned_vehicle: null, destination_warehouse: 'WH-02', status: 'ALLOCATED', eta_delivery: '16:30', temperature_c: -17.9, condition_status: 'Temp Watch (-17.9°C)', delayed: 0 },
      { id: 'CONT-1026', bol_number: 'BOL-99430', booking_number: 'BK-7718', container_type: 'Hazmat', priority: 'Medium', location: 'Yard C', assigned_ship: 'SH-101', assigned_vehicle: null, destination_warehouse: 'WH-03', status: 'WAITING QUEUE', eta_delivery: '17:15', temperature_c: 14.2, condition_status: 'Sealed / Pressure OK', delayed: 1 },
      { id: 'CONT-1027', bol_number: 'BOL-99432', booking_number: 'BK-7721', container_type: 'Standard', priority: 'Medium', location: 'WH-02', assigned_ship: 'SH-101', assigned_vehicle: null, destination_warehouse: 'WH-02', status: 'DELIVERED', eta_delivery: 'Completed', temperature_c: 19.5, condition_status: 'Normal', delayed: 0 },
      { id: 'CONT-1028', bol_number: 'BOL-99439', booking_number: 'BK-7729', container_type: 'Reefer', priority: 'High', location: 'Ship Hold SH-104', assigned_ship: 'SH-104', assigned_vehicle: null, destination_warehouse: 'WH-02', status: 'WAITING QUEUE', eta_delivery: '19:00', temperature_c: -19.1, condition_status: 'Nominal (-19.1°C)', delayed: 0 },
      { id: 'CONT-1029', bol_number: 'BOL-99441', booking_number: 'BK-7733', container_type: 'Standard', priority: 'Low', location: 'Ship Hold SH-102', assigned_ship: 'SH-102', assigned_vehicle: null, destination_warehouse: 'WH-01', status: 'WAITING QUEUE', eta_delivery: '17:45', temperature_c: 22.0, condition_status: 'Normal', delayed: 0 },
    ],
    dispatches: [
      { id: 'DSP-04', mode: 'Road', route_name: 'Highway Corridor NH-48', vehicle_id: 'V-05', container_ids: 'CONT-1024,CONT-1025', warehouse_id: 'WH-02', gate_pass_status: 'Issued', scheduled_time: '16:15', delivery_status: 'Scheduled', priority: 'High' },
      { id: 'DSP-05', mode: 'Rail', route_name: 'Inland Freight Express R-12', vehicle_id: 'V-02', container_ids: 'CONT-1027', warehouse_id: 'WH-02', gate_pass_status: 'Cleared', scheduled_time: '15:50', delivery_status: 'Ready', priority: 'Medium' },
      { id: 'DSP-06', mode: 'Road', route_name: 'Industrial West Gate', vehicle_id: null, container_ids: 'CONT-1026', warehouse_id: 'WH-03', gate_pass_status: 'Pending Inspection', scheduled_time: '17:30', delivery_status: 'Delayed', priority: 'Medium' },
    ],
    maintenance_logs: [
      { id: 'M-01', asset_id: 'D-04', asset_type: 'Dock', issue: 'Hydraulic fender & shore power upgrade', scheduled_date: 'Today 18:00', status: 'In Progress', last_service_date: '2026-10-12' },
      { id: 'M-02', asset_id: 'V-06', asset_type: 'Vehicle', issue: 'Axle bearing replacement', scheduled_date: 'Today 17:00', status: 'In Progress', last_service_date: '2026-09-28' },
      { id: 'M-03', asset_id: 'C-04', asset_type: 'Crane', issue: 'Hoist cable tension & motor check (340h)', scheduled_date: 'Tomorrow 09:00', status: 'Upcoming', last_service_date: '2026-11-01' },
      { id: 'M-04', asset_id: 'V-03', asset_type: 'Vehicle', issue: 'Fuel injector service & refuel required', scheduled_date: 'Today 16:00', status: 'Overdue', last_service_date: '2026-10-04' },
    ],
    alerts: [
      { id: 'ALT-01', title: 'Warehouse WH-03 Critical Capacity', message: 'WH-03 is at 95% (570/600). Recommend rerouting new cargo to WH-02.', severity: 'Critical', module: 'Warehouse', timestamp: '14:18', resolved: 0 },
      { id: 'ALT-02', title: 'Vehicle V-03 Low Fuel', message: 'V-03 fuel level dropped to 28%. Schedule refuel before heavy haulage.', severity: 'Warning', module: 'Fleet', timestamp: '14:12', resolved: 0 },
      { id: 'ALT-03', title: 'Crane C-04 Maintenance Due', message: 'C-04 has reached 340 operating hours since last service.', severity: 'Warning', module: 'Equipment', timestamp: '14:05', resolved: 0 },
      { id: 'ALT-04', title: 'Ship SH-102 Approaching', message: 'MV Atlas Meridian (300 containers) arriving at 15:10. Dock D-02 recommended.', severity: 'Info', module: 'Ship & Dock', timestamp: '14:22', resolved: 0 },
    ],
  };
}

function loadRawState() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    }
  } catch {
    // ignore storage errors
  }
  const fresh = createInitialState();
  saveRawState(fresh);
  return fresh;
}

function saveRawState(state) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore
  }
}

const round1 = (n) => Math.round(n * 10) / 10;

function addAlert(state, title, message, severity, module) {
  const now = new Date();
  const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  state.alerts.unshift({
    id: `ALT-${state.alerts.length + 1}-${Date.now().toString().slice(-4)}`,
    title,
    message,
    severity,
    module,
    timestamp: ts,
    resolved: 0,
  });
}

function computeKpis(state) {
  const { docks, ships, cranes, vehicles, drivers, containers, warehouses, dispatches } = state;
  const total_docks = docks.length;
  const occupied_docks = docks.filter((d) => d.status === 'Occupied').length;
  const available_docks = docks.filter((d) => d.status === 'Available').length;
  const maint_docks = docks.filter((d) => d.status === 'Under Maintenance').length;
  const usable_docks = Math.max(1, total_docks - maint_docks);
  const dock_occupancy = round1((occupied_docks / usable_docks) * 100);

  const incoming_ships = ships.filter((s) => s.status === 'Incoming').length;
  const docked_ships = ships.filter((s) => s.status === 'Docked').length;
  const delayed_ships = ships.filter((s) => s.delay_minutes > 0 || s.status === 'Delayed').length;

  const active_cranes = cranes.filter((c) => c.status === 'Active').length;
  const idle_cranes = cranes.filter((c) => c.status === 'Idle').length;
  const offline_cranes = cranes.filter((c) => c.status === 'Offline' || c.status === 'Maintenance').length;
  const op_cranes = cranes.filter((c) => c.status === 'Active' || c.status === 'Idle');
  const crane_utilization = round1(op_cranes.reduce((a, c) => a + c.workload, 0) / Math.max(1, op_cranes.length));

  const avail_vehicles = vehicles.filter((v) => v.availability === 'Available').length;
  const op_vehicles = vehicles.filter((v) => v.availability !== 'Maintenance').length;
  const fleet_availability = round1((op_vehicles / Math.max(1, vehicles.length)) * 100);

  const avail_drivers = drivers.filter((d) => d.availability === 'Available').length;
  const waiting_containers = containers.filter((c) => ['WAITING QUEUE', 'ALLOCATED', 'LOADING SLOT'].includes(c.status)).length;
  const delayed_shipments = containers.filter((c) => c.delayed === 1).length + dispatches.filter((d) => d.delivery_status === 'Delayed').length;

  const total_wh_cap = warehouses.reduce((a, w) => a + w.capacity, 0);
  const total_wh_occ = warehouses.reduce((a, w) => a + w.occupied, 0);
  const warehouse_utilization = round1((total_wh_occ / Math.max(1, total_wh_cap)) * 100);

  const avg_turnaround = round1(ships.reduce((a, s) => a + s.turnaround_hours + s.delay_minutes / 60, 0) / Math.max(1, ships.length));
  const container_wait_mins = round1(24 + waiting_containers * 8.5 + delayed_shipments * 14 + Math.max(0, offline_cranes) * 22);
  const fuel_consumption_lph = round1(vehicles.filter((v) => v.availability !== 'Maintenance').reduce((a, v) => a + (v.availability === 'Assigned' ? 18 : 4), 0));

  const equip_unavail_pct = (offline_cranes / Math.max(1, cranes.length)) * 60 + ((vehicles.length - op_vehicles) / Math.max(1, vehicles.length)) * 40;
  const delay_factor = Math.min(100, delayed_ships * 18 + delayed_shipments * 10);
  const stress_raw = 0.30 * dock_occupancy + 0.25 * warehouse_utilization + 0.25 * delay_factor + 0.20 * equip_unavail_pct;
  const port_stress_score = Math.round(Math.max(5, Math.min(100, stress_raw)));

  let stress_band = 'Critical Congestion';
  if (port_stress_score <= 30) stress_band = 'Normal Operations';
  else if (port_stress_score <= 60) stress_band = 'Moderate Congestion';
  else if (port_stress_score <= 80) stress_band = 'High Congestion';

  const port_health_score = Math.max(0, 100 - Math.round(port_stress_score * 0.85));

  return {
    incoming_ships,
    docked_ships,
    available_docks,
    occupied_docks,
    maintenance_docks: maint_docks,
    active_cranes,
    idle_cranes,
    offline_cranes,
    available_vehicles: avail_vehicles,
    total_vehicles: vehicles.length,
    available_drivers: avail_drivers,
    total_drivers: drivers.length,
    waiting_containers,
    total_containers: containers.length,
    warehouse_capacity: total_wh_cap,
    warehouse_occupied: total_wh_occ,
    warehouse_utilization,
    delayed_shipments,
    delayed_ships,
    port_health_score,
    port_stress_score,
    stress_band,
    ship_turnaround_hours: avg_turnaround,
    dock_occupancy_pct: dock_occupancy,
    fleet_availability_pct: fleet_availability,
    crane_utilization_pct: crane_utilization,
    container_waiting_mins: container_wait_mins,
    fuel_consumption_lph,
  };
}

function scoreCranes(cranes, dockId, cargoType = 'Standard') {
  return cranes
    .map((c) => {
      const avail = c.status === 'Idle' ? 100 : c.status === 'Active' ? 55 : 0;
      const health = c.health;
      const dist = dockId && c.assigned_dock === dockId ? 100 : Math.max(10, 100 - c.distance_score * 0.45);
      const compat = c.cargo_compatibility.split(',').some((k) => cargoType.toLowerCase().includes(k.trim().toLowerCase()));
      const ready = compat ? 95 : 65;
      const workload = Math.max(0, 100 - c.workload);
      const total = c.status === 'Offline' || c.status === 'Maintenance' ? 0 : round1(0.30 * avail + 0.25 * health + 0.20 * dist + 0.15 * ready + 0.10 * workload);

      const reasons = [];
      if (c.status === 'Idle') reasons.push('Immediately available (Idle)');
      else if (c.status === 'Active') reasons.push(`Currently active on ${c.assigned_dock} (shared capacity)`);
      else reasons.push(`Unavailable (${c.status})`);
      if (c.health >= 90) reasons.push(`Excellent equipment health (${c.health}%)`);
      else if (c.health >= 75) reasons.push(`Good equipment health (${c.health}%)`);
      reasons.push(dockId && c.assigned_dock === dockId ? `Positioned directly at ${dockId}` : `Low transfer distance (${Math.round(c.distance_score)}m)`);
      if (c.workload <= 30) reasons.push(`Low current workload (${c.workload}%)`);
      if (compat) reasons.push(`Certified for ${cargoType}`);

      return {
        id: c.id,
        name: c.name,
        status: c.status,
        score: total,
        breakdown: {
          availability: round1(avail),
          health: round1(health),
          distance: round1(dist),
          fuel_or_readiness: round1(ready),
          workload: round1(workload),
        },
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}

function scoreVehicles(vehicles) {
  return vehicles
    .map((v) => {
      const avail = v.availability === 'Available' ? 100 : v.availability === 'Assigned' ? 35 : 0;
      const health = v.health;
      const dist = Math.max(10, 100 - v.distance_meters * 0.22);
      const fuel = v.fuel_level;
      const workload = Math.max(0, 100 - v.workload);
      const total = v.availability === 'Maintenance' ? 0 : round1(0.30 * avail + 0.25 * health + 0.20 * dist + 0.15 * fuel + 0.10 * workload);

      const reasons = [v.availability === 'Available' ? 'Available for immediate dispatch' : `Status: ${v.availability}`];
      reasons.push(v.distance_meters <= 120 ? `Closest staging proximity (${v.distance_meters}m at ${v.location})` : `Located at ${v.location} (${v.distance_meters}m)`);
      if (v.fuel_level >= 75) reasons.push(`High fuel reserve (${v.fuel_level}%)`);
      else if (v.fuel_level < 35) reasons.push(`Warning: Low fuel (${v.fuel_level}%)`);
      if (v.health >= 88) reasons.push(`Optimal mechanical health (${v.health}%)`);

      return {
        id: v.id,
        name: v.vehicle_type,
        status: v.availability,
        score: total,
        breakdown: {
          availability: round1(avail),
          health: round1(health),
          distance: round1(dist),
          fuel_or_readiness: round1(fuel),
          workload: round1(workload),
        },
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}

function scoreDrivers(drivers, vehicleType = '') {
  return drivers
    .map((d) => {
      const avail = d.availability === 'Available' ? 100 : d.availability === 'Assigned' ? 30 : 0;
      const duty = d.duty_status === 'On Duty' ? 100 : 0;
      const compat = !vehicleType || d.compatibility.toLowerCase().includes(vehicleType.toLowerCase());
      const compatScore = compat ? 100 : 45;
      const workload = d.availability === 'Available' ? 95 : 35;
      const total = d.duty_status !== 'On Duty' ? 0 : round1(0.35 * avail + 0.30 * duty + 0.20 * compatScore + 0.15 * workload);

      const reasons = [d.availability === 'Available' ? `On duty and available (${d.current_trip})` : `Currently ${d.availability} (${d.duty_status})`];
      if (compat && vehicleType) reasons.push(`Certified for ${vehicleType}`);
      if (d.assigned_vehicle) reasons.push(`Pre-paired with ${d.assigned_vehicle}`);

      return {
        id: d.id,
        name: d.name,
        status: d.availability,
        score: total,
        breakdown: {
          availability: round1(avail),
          health: round1(duty),
          distance: round1(compatScore),
          fuel_or_readiness: d.duty_status === 'On Duty' ? 100 : 0,
          workload: round1(workload),
        },
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}

function recommendDockForShip(state, ship) {
  const priorityBonus = { High: 15, Medium: 8, Low: 0 }[ship.priority] || 0;
  const candidates = state.docks.map((d) => {
    if (d.status === 'Under Maintenance') {
      return { dock_id: d.id, name: d.name, status: d.status, score: 0, est_wait_mins: 999, reasons: ['Dock is currently under scheduled maintenance'] };
    }
    const avail = d.status === 'Available' ? 100 : 20;
    const capFit = d.max_capacity >= ship.cargo_quantity ? 100 : Math.max(30, Math.floor((d.max_capacity / Math.max(1, ship.cargo_quantity)) * 100));
    const dockCranes = state.cranes.filter((c) => c.assigned_dock === d.id && c.status !== 'Offline');
    const craneAvg = dockCranes.length ? dockCranes.reduce((a, c) => a + c.health, 0) / dockCranes.length : 0;
    const craneScore = Math.min(100, dockCranes.length * 50 + craneAvg * 0.4);
    const waitMins = d.status === 'Available' ? 0 : 135;
    const congestion = d.status === 'Available' ? 95 : 25;
    const score = round1(0.40 * avail + 0.25 * capFit + 0.20 * craneScore + 0.15 * congestion + priorityBonus * 0.2);

    const reasons = [];
    reasons.push(d.status === 'Available' ? 'Berth is immediately available (0 min queue wait)' : `Currently occupied by ${d.current_ship_id} (~${waitMins} min wait)`);
    reasons.push(d.max_capacity >= ship.cargo_quantity ? `Berth capacity (${d.max_capacity} TEU) fits ${ship.cargo_quantity} containers` : `Tight berth capacity (${d.max_capacity} vs ${ship.cargo_quantity} cargo)`);
    if (dockCranes.length) reasons.push(`Equipped with healthy crane(s): ${dockCranes.map((c) => c.id).join(', ')}`);
    if (ship.cargo_type.includes('Reefer') && (d.id === 'D-02' || d.id === 'D-03')) reasons.push('Direct reefer power corridor to Warehouse WH-02');

    return { dock_id: d.id, name: d.name, status: d.status, score, est_wait_mins: waitMins, reasons };
  }).sort((a, b) => b.score - a.score);

  const best = candidates[0] || null;
  const craneRanks = scoreCranes(state.cranes, best?.dock_id || null, ship.cargo_type);
  const vehicleRanks = scoreVehicles(state.vehicles);
  const bestVeh = vehicleRanks[0] || null;
  const driverRanks = scoreDrivers(state.drivers, bestVeh?.name || '');

  return {
    ship,
    recommended_dock: best,
    all_docks: candidates,
    recommended_resources: {
      dock: best,
      crane: craneRanks[0] || null,
      vehicle: bestVeh,
      driver: driverRanks[0] || null,
    },
    rankings: { cranes: craneRanks, vehicles: vehicleRanks, drivers: driverRanks },
  };
}

function computeEquipmentRisks(state) {
  const risks = [];
  state.cranes.forEach((c) => {
    const raw = (100 - c.health) * 1.4 + (c.hours_since_service / 400) * 45 + (c.status === 'Offline' ? 15 : 0);
    const risk = Math.min(99, Math.max(5, Math.round(raw)));
    const band = risk >= 70 ? 'Critical' : risk >= 45 ? 'High' : risk >= 25 ? 'Moderate' : 'Low';
    risks.push({
      asset_id: c.id,
      asset_type: 'Crane',
      name: c.name,
      health: c.health,
      hours_since_service: c.hours_since_service,
      risk_score: risk,
      risk_band: band,
      recommendation: risk >= 45 ? 'Schedule immediate inspection' : 'Nominal — routine check',
    });
  });
  state.vehicles.forEach((v) => {
    const raw = (100 - v.health) * 1.3 + (v.hours_since_service / 450) * 40 + (v.fuel_level < 30 ? 20 : 0);
    const risk = Math.min(99, Math.max(5, Math.round(raw)));
    const band = risk >= 70 ? 'Critical' : risk >= 45 ? 'High' : risk >= 25 ? 'Moderate' : 'Low';
    const rec = [];
    if (v.fuel_level < 35) rec.push('Refuel required');
    if (v.hours_since_service > 300) rec.push('Overdue service interval');
    if (v.health < 75) rec.push('Diagnostic check advised');
    risks.push({
      asset_id: v.id,
      asset_type: 'Vehicle',
      name: v.vehicle_type,
      health: v.health,
      hours_since_service: v.hours_since_service,
      risk_score: risk,
      risk_band: band,
      recommendation: rec.length ? rec.join(', ') : 'Nominal — ready for dispatch',
    });
  });
  return risks.sort((a, b) => b.risk_score - a.risk_score);
}

function computeWarehouseRecommendations(state) {
  const sorted = [...state.warehouses].sort((a, b) => a.occupied / Math.max(1, a.capacity) - b.occupied / Math.max(1, b.capacity));
  const bestAlt = sorted[0] || null;
  const warnings = [];
  const enriched = state.warehouses.map((w) => {
    const pct = round1((w.occupied / Math.max(1, w.capacity)) * 100);
    const status = pct >= 90 ? 'Critical' : pct >= 80 ? 'High' : 'Normal';
    const free = w.capacity - w.occupied;
    let altMsg = null;
    if (pct >= 85 && bestAlt && bestAlt.id !== w.id) {
      const altFree = bestAlt.capacity - bestAlt.occupied;
      const altPct = round1((bestAlt.occupied / bestAlt.capacity) * 100);
      altMsg = `Reroute overflow containers to ${bestAlt.id} (${altFree} slots free, ${altPct}% occupied)`;
      warnings.push({ warehouse_id: w.id, severity: status, occupancy_pct: pct, recommendation: altMsg, target_warehouse: bestAlt.id });
    }
    return { ...w, occupancy_pct: pct, available_space: free, status, alternative_recommendation: altMsg };
  });
  return { warehouses: enriched, warnings, recommended_overflow_target: bestAlt?.id || null };
}

function computeDispatchRecommendations(state) {
  const ready = state.containers.filter((c) => ['IN TRANSIT', 'DELIVERED', 'ALLOCATED'].includes(c.status));
  const topVeh = scoreVehicles(state.vehicles)[0] || null;
  const dispatches = state.dispatches.map((dp) => ({
    ...dp,
    recommended_vehicle: dp.vehicle_id || topVeh?.id || 'Pending',
    explainability: `${dp.mode === 'Rail' ? 'Rail corridor minimizes highway congestion for bulk/cleared batch' : 'Road corridor fastest for High-priority cold-chain delivery'}; Priority: ${dp.priority}; Gate pass: ${dp.gate_pass_status}.`,
  }));
  return { dispatches, ready_container_count: ready.length, best_dispatch_vehicle: topVeh };
}

function computePredictiveInsights(state) {
  const kpis = computeKpis(state);
  const risks = computeEquipmentRisks(state);
  const wh = computeWarehouseRecommendations(state);
  const highRisk = risks.filter((r) => r.risk_score >= 45);
  const critWh = wh.warehouses.filter((w) => w.occupancy_pct >= 85);
  const delayProb = Math.min(95, Math.round(18 + kpis.port_stress_score * 0.65 + kpis.offline_cranes * 14));

  const forecasts = [
    { id: 'PRED-01', category: 'Ship Delay Risk', metric: `${delayProb}% probability`, horizon: 'Next 4 Hours', severity: delayProb >= 60 ? 'High' : 'Moderate', detail: `Driven by ${kpis.dock_occupancy_pct}% berth load and ${kpis.waiting_containers} queued containers.` },
    { id: 'PRED-02', category: 'Peak Demand Surge', metric: '16:00 – 19:30 (3 incoming vessels, +920 TEU surge)', horizon: 'Next 6 Hours', severity: kpis.incoming_ships >= 3 ? 'High' : 'Normal', detail: `${kpis.incoming_ships} vessels scheduled; recommend pre-staging D-02 & C-03.` },
    { id: 'PRED-03', category: 'Maintenance Risk', metric: `${highRisk.length} asset(s) flagged`, horizon: 'Next 24 Hours', severity: highRisk.some((a) => a.risk_score >= 70) ? 'Critical' : 'Warning', detail: highRisk.slice(0, 3).map((a) => `${a.asset_id} (${a.risk_score}% risk)`).join(', ') || 'All assets nominal' },
    { id: 'PRED-04', category: 'Warehouse Overflow ETA', metric: critWh.length ? `${critWh[0].id} in ~2.4 hrs` : 'No overflow expected', horizon: 'Next 3 Hours', severity: critWh.length ? 'Critical' : 'Normal', detail: critWh.length ? critWh[0].alternative_recommendation : 'Storage capacity balanced across yards.' },
  ];

  const b = kpis.port_stress_score;
  const trend = [
    { hour: 'Now', projected_stress: b, with_ai_recovery: Math.max(15, b - 12) },
    { hour: '+1h', projected_stress: Math.min(98, b + 6), with_ai_recovery: Math.max(15, b - 10) },
    { hour: '+2h', projected_stress: Math.min(99, b + 14), with_ai_recovery: Math.max(18, b - 14) },
    { hour: '+3h', projected_stress: Math.min(100, b + 19), with_ai_recovery: Math.max(18, b - 18) },
    { hour: '+4h', projected_stress: Math.min(100, b + 12), with_ai_recovery: Math.max(15, b - 22) },
    { hour: '+5h', projected_stress: Math.min(95, b + 5), with_ai_recovery: Math.max(12, b - 25) },
  ];
  return { forecasts, trend };
}

function analyzeRippleEffect(state, scenarioType, targetId = null) {
  const baseKpis = computeKpis(state);
  const craneRanks = scoreCranes(state.cranes, 'D-01', 'Reefer');
  const vehicleRanks = scoreVehicles(state.vehicles);
  const whRec = computeWarehouseRecommendations(state);
  const altWh = whRec.recommended_overflow_target || 'WH-02';
  const bestBackupCrane = craneRanks.find((c) => c.id !== (targetId || 'C-02') && c.score > 0) || craneRanks[0];
  const bestBackupVehicle = vehicleRanks.find((v) => v.status === 'Available') || vehicleRanks[0];

  if (scenarioType === 'crane_failure') {
    const craneId = targetId || 'C-02';
    const crane = state.cranes.find((c) => c.id === craneId) || state.cranes[1];
    const shipId = crane.assigned_ship || 'SH-101';
    const dockId = crane.assigned_dock || 'D-01';
    const affCont = state.containers.filter((c) => c.assigned_ship === shipId).slice(0, 3);
    const affVeh = affCont.map((c) => c.assigned_vehicle).filter(Boolean);
    if (!affVeh.length) affVeh.push('V-05');
    const affDisp = state.dispatches.filter((d) => d.delivery_status !== 'Dispatched').map((d) => d.id).slice(0, 2);

    return {
      scenario_type: scenarioType,
      trigger_label: `Crane ${craneId} Offline / Mechanical Fault`,
      ripple_nodes: [
        { id: craneId, type: 'Crane', label: `Crane ${craneId}`, status: 'Offline', impact: 'Root Disruption' },
        { id: shipId, type: 'Ship', label: `Ship ${shipId}`, status: 'Delayed', impact: '+95 min loading delay' },
        { id: affCont[0]?.id || 'CONT-1024', type: 'Container', label: affCont[0]?.id || 'CONT-1024', status: 'Delayed', impact: 'Berth crane queue stalled' },
        { id: affVeh[0], type: 'Vehicle', label: `Vehicle ${affVeh[0]}`, status: 'Waiting', impact: 'Idle at staging lane (+45m)' },
        { id: 'WH-02', type: 'Warehouse', label: 'Warehouse WH-02', status: 'Pressure', impact: 'Burst arrival spike expected' },
        { id: affDisp[0] || 'DSP-04', type: 'Dispatch', label: `Dispatch ${affDisp[0] || 'DSP-04'}`, status: 'At Risk', impact: 'Gate slot window missed' },
      ],
      affected_table: [
        { component: `Ship ${shipId}`, category: 'Vessel', impact: 'Unloading/Loading Delay (+95 mins)', severity: 'Critical' },
        { component: affCont.map((c) => c.id).join(', ') || 'CONT-1024', category: 'Containers', impact: 'Processing stalled in Loading Slot', severity: 'High' },
        { component: `Vehicle ${affVeh.join(', ')}`, category: 'Fleet', impact: 'Waiting idle at berth apron', severity: 'High' },
        { component: `Dispatch ${affDisp.join(', ')}`, category: 'Dispatch', impact: 'Road/Rail window slip (+60 mins)', severity: 'Medium' },
        { component: 'Warehouse WH-02', category: 'Storage', impact: 'Delayed batch surge pressure', severity: 'Medium' },
      ],
      recovery_steps: [
        { action: `Reassign Backup Crane ${bestBackupCrane.id} to ${dockId}/${shipId}`, reason: bestBackupCrane.reasons.slice(0, 3).join('; '), score: bestBackupCrane.score, type: 'reassign_crane', target: bestBackupCrane.id },
        { action: `Dispatch ${bestBackupVehicle.id} to clear High-priority Reefer CONT-1024`, reason: bestBackupVehicle.reasons.slice(0, 2).join('; '), score: bestBackupVehicle.score, type: 'reassign_vehicle', target: bestBackupVehicle.id },
        { action: `Shift ${affDisp[0] || 'DSP-04'} slot by +20 mins & prioritize Reefer gate-pass`, reason: 'Protects cold-chain SLA while absorbing crane transfer time', score: 91.5, type: 'adjust_dispatch', target: affDisp[0] || 'DSP-04' },
      ],
      comparison: {
        baseline: { port_stress_score: baseKpis.port_stress_score, ship_turnaround_hours: baseKpis.ship_turnaround_hours, container_waiting_mins: baseKpis.container_waiting_mins, delayed_shipments: baseKpis.delayed_shipments },
        disrupted: { port_stress_score: Math.min(100, baseKpis.port_stress_score + 28), ship_turnaround_hours: round1(baseKpis.ship_turnaround_hours + 2.4), container_waiting_mins: round1(baseKpis.container_waiting_mins + 48), delayed_shipments: baseKpis.delayed_shipments + affCont.length },
        recovered: { port_stress_score: Math.max(18, baseKpis.port_stress_score + 4), ship_turnaround_hours: round1(baseKpis.ship_turnaround_hours + 0.4), container_waiting_mins: round1(baseKpis.container_waiting_mins + 8), delayed_shipments: Math.max(0, baseKpis.delayed_shipments) },
      },
    };
  }

  if (scenarioType === 'warehouse_congestion') {
    return {
      scenario_type: scenarioType,
      trigger_label: 'Warehouse WH-03 Capacity Saturation (100%)',
      ripple_nodes: [
        { id: 'WH-03', type: 'Warehouse', label: 'Warehouse WH-03', status: 'Critical', impact: '600/600 Full — Intake Halted' },
        { id: 'CONT-1026', type: 'Container', label: 'CONT-1026 (Hazmat)', status: 'Blocked', impact: 'No intake bay available' },
        { id: 'V-05', type: 'Vehicle', label: 'Fleet Queue', status: 'Waiting', impact: 'Trucks queuing at Yard C gate' },
        { id: 'D-01', type: 'Dock', label: 'Berth D-01', status: 'Congested', impact: 'Apron buffer overflowing' },
        { id: 'DSP-06', type: 'Dispatch', label: 'Dispatch DSP-06', status: 'Delayed', impact: 'Blocked outbound staging' },
      ],
      affected_table: [
        { component: 'Warehouse WH-03', category: 'Storage', impact: '100% saturated — intake locked', severity: 'Critical' },
        { component: 'CONT-1026 & Yard C', category: 'Containers', impact: 'Yard spillover blocking haulage lanes', severity: 'High' },
        { component: 'Berth D-01 Apron', category: 'Dock', impact: 'Crane offload rate throttled by 40%', severity: 'High' },
        { component: 'Dispatch DSP-06', category: 'Dispatch', impact: 'Gate clearance delayed +75 mins', severity: 'Medium' },
      ],
      recovery_steps: [
        { action: `Reroute Yard C & incoming containers to ${altWh} (50% spare capacity)`, reason: 'Eliminates Yard C intake deadlock immediately', score: 94.0, type: 'reroute_warehouse', target: altWh },
        { action: 'Expedite Dispatch DSP-05 (Rail) & DSP-06 Gate-Pass Clearance', reason: 'Frees 120 warehouse slots within 35 mins', score: 89.2, type: 'expedite_dispatch', target: 'DSP-06' },
      ],
      comparison: {
        baseline: { port_stress_score: baseKpis.port_stress_score, ship_turnaround_hours: baseKpis.ship_turnaround_hours, container_waiting_mins: baseKpis.container_waiting_mins, delayed_shipments: baseKpis.delayed_shipments },
        disrupted: { port_stress_score: Math.min(100, baseKpis.port_stress_score + 24), ship_turnaround_hours: round1(baseKpis.ship_turnaround_hours + 1.9), container_waiting_mins: round1(baseKpis.container_waiting_mins + 55), delayed_shipments: baseKpis.delayed_shipments + 3 },
        recovered: { port_stress_score: Math.max(15, baseKpis.port_stress_score - 5), ship_turnaround_hours: round1(baseKpis.ship_turnaround_hours + 0.2), container_waiting_mins: round1(baseKpis.container_waiting_mins + 4), delayed_shipments: Math.max(0, baseKpis.delayed_shipments - 1) },
      },
    };
  }

  if (scenarioType === 'vehicle_shortage') {
    return {
      scenario_type: scenarioType,
      trigger_label: 'Fleet Vehicle Shortage (V-01 & V-03 Unavailable)',
      ripple_nodes: [
        { id: 'FLEET', type: 'Vehicle', label: 'V-01 & V-03 Down', status: 'Offline', impact: '33% haulage drop' },
        { id: 'CONT-1021', type: 'Container', label: 'CONT-1021 & CONT-1025', status: 'Delayed', impact: 'Stranded on Berth D-01' },
        { id: 'C-01', type: 'Crane', label: 'Crane C-01', status: 'Throttled', impact: 'Waiting for chassis pickup' },
        { id: 'DSP-04', type: 'Dispatch', label: 'Dispatch DSP-04', status: 'At Risk', impact: 'Missing feeder tractors' },
      ],
      affected_table: [
        { component: 'Vehicles V-01, V-03', category: 'Fleet', impact: 'Pulled for emergency service / low fuel', severity: 'Critical' },
        { component: 'Crane C-01', category: 'Crane', impact: 'Idle cycles waiting for apron trucks', severity: 'High' },
        { component: 'CONT-1021, CONT-1025', category: 'Containers', impact: 'Apron dwell time +50 mins', severity: 'High' },
        { component: 'Dispatch DSP-04', category: 'Dispatch', impact: 'Departure pushed back +40 mins', severity: 'Medium' },
      ],
      recovery_steps: [
        { action: `Reassign AGV ${bestBackupVehicle.id} + Straddle Carrier V-02 to Berth D-01 loop`, reason: bestBackupVehicle.reasons.slice(0, 2).join('; '), score: bestBackupVehicle.score, type: 'reassign_vehicle', target: bestBackupVehicle.id },
        { action: 'Pair Standby Driver DR-05 with V-02 for continuous shuttle', reason: 'DR-05 is certified for multi-chassis operations and currently standby', score: 92.0, type: 'assign_driver', target: 'DR-05' },
      ],
      comparison: {
        baseline: { port_stress_score: baseKpis.port_stress_score, ship_turnaround_hours: baseKpis.ship_turnaround_hours, container_waiting_mins: baseKpis.container_waiting_mins, delayed_shipments: baseKpis.delayed_shipments },
        disrupted: { port_stress_score: Math.min(100, baseKpis.port_stress_score + 21), ship_turnaround_hours: round1(baseKpis.ship_turnaround_hours + 1.6), container_waiting_mins: round1(baseKpis.container_waiting_mins + 42), delayed_shipments: baseKpis.delayed_shipments + 2 },
        recovered: { port_stress_score: Math.max(18, baseKpis.port_stress_score + 2), ship_turnaround_hours: round1(baseKpis.ship_turnaround_hours + 0.3), container_waiting_mins: round1(baseKpis.container_waiting_mins + 6), delayed_shipments: baseKpis.delayed_shipments },
      },
    };
  }

  const isSudden = scenarioType === 'sudden_arrival';
  return {
    scenario_type: scenarioType,
    trigger_label: isSudden ? 'Sudden High-Priority Vessel Arrival (SH-105, 520 TEU)' : 'Incoming Ship Delay (SH-102 Delayed +120 min)',
    ripple_nodes: [
      { id: isSudden ? 'SH-105' : 'SH-102', type: 'Ship', label: isSudden ? 'SH-105 (520 TEU)' : 'SH-102 (+120m)', status: 'Alert', impact: 'Berth schedule collision' },
      { id: 'D-02', type: 'Dock', label: 'Berth D-02', status: 'Contested', impact: 'Concurrent berth contention' },
      { id: 'C-03', type: 'Crane', label: 'Crane C-03', status: 'Overloaded', impact: 'Peak lift demand spike' },
      { id: 'WH-01', type: 'Warehouse', label: 'Warehouse WH-01', status: 'Pressure', impact: '85% -> 96% surge risk' },
      { id: 'DSP-05', type: 'Dispatch', label: 'Rail DSP-05', status: 'Reschedule', impact: 'Slot realignment needed' },
    ],
    affected_table: [
      { component: 'Berth D-02 & D-03', category: 'Docks', impact: 'Schedule overlap across incoming ships', severity: 'Critical' },
      { component: 'Crane C-03 & C-04', category: 'Cranes', impact: 'Projected 94% peak utilization', severity: 'High' },
      { component: 'Warehouse WH-01', category: 'Storage', impact: 'Risk of exceeding 95% threshold', severity: 'High' },
      { component: 'Rail Dispatch DSP-05', category: 'Dispatch', impact: 'Needs earlier departure to free yard', severity: 'Medium' },
    ],
    recovery_steps: [
      { action: 'Allocate D-02 to High-Priority vessel & D-03 to SH-102', reason: 'Minimizes total weighted turnaround across priority tiers', score: 93.4, type: 'allocate_dock', target: 'D-02' },
      { action: `Divert standard overflow cargo to ${altWh} & trigger Rail DSP-05 early`, reason: 'Keeps WH-01 below 88% critical warning line', score: 90.1, type: 'reroute_warehouse', target: altWh },
    ],
    comparison: {
      baseline: { port_stress_score: baseKpis.port_stress_score, ship_turnaround_hours: baseKpis.ship_turnaround_hours, container_waiting_mins: baseKpis.container_waiting_mins, delayed_shipments: baseKpis.delayed_shipments },
      disrupted: { port_stress_score: Math.min(100, baseKpis.port_stress_score + 25), ship_turnaround_hours: round1(baseKpis.ship_turnaround_hours + 2.1), container_waiting_mins: round1(baseKpis.container_waiting_mins + 38), delayed_shipments: baseKpis.delayed_shipments + 3 },
      recovered: { port_stress_score: Math.max(20, baseKpis.port_stress_score + 3), ship_turnaround_hours: round1(baseKpis.ship_turnaround_hours + 0.3), container_waiting_mins: round1(baseKpis.container_waiting_mins + 7), delayed_shipments: baseKpis.delayed_shipments },
    },
  };
}

function buildPayload(state) {
  const kpis = computeKpis(state);
  const wh = computeWarehouseRecommendations(state);
  const incoming_recommendations = {};
  state.ships.filter((s) => s.status === 'Incoming').forEach((s) => {
    incoming_recommendations[s.id] = recommendDockForShip(state, s);
  });
  return {
    ...state,
    kpis,
    warehouses_enriched: wh.warehouses,
    warehouse_warnings: wh.warnings,
    recommended_overflow_target: wh.recommended_overflow_target,
    equipment_risks: computeEquipmentRisks(state),
    dispatch_info: computeDispatchRecommendations(state),
    predictive: computePredictiveInsights(state),
    incoming_recommendations,
    resource_rankings: {
      cranes: scoreCranes(state.cranes, 'D-02', 'Standard'),
      vehicles: scoreVehicles(state.vehicles),
      drivers: scoreDrivers(state.drivers),
    },
  };
}

export const localEngine = {
  getState: () => buildPayload(loadRawState()),

  resetState: () => {
    const fresh = createInitialState();
    saveRawState(fresh);
    return buildPayload(fresh);
  },

  registerShip: (req) => {
    const state = loadRawState();
    const shipId = req.id?.trim() || `SH-${101 + state.ships.length}`;
    const turnaround = round1(Math.max(6.0, Number(req.cargo_quantity) / 38.0));
    state.ships.push({
      id: shipId,
      name: req.name,
      eta: req.eta,
      cargo_quantity: Number(req.cargo_quantity),
      cargo_type: req.cargo_type,
      priority: req.priority || 'High',
      status: 'Incoming',
      assigned_dock: null,
      turnaround_hours: turnaround,
      delay_minutes: 0,
    });
    const cCnt = state.containers.length + 1;
    const cType = req.cargo_type.includes('Reefer') || req.cargo_type.includes('Pharma') ? 'Reefer' : 'Standard';
    const temp = cType === 'Reefer' ? -18.5 : 20.5;
    state.containers.push({
      id: `CONT-${1030 + cCnt}`,
      bol_number: `BOL-${99500 + cCnt}`,
      booking_number: `BK-${7800 + cCnt}`,
      container_type: cType,
      priority: req.priority || 'High',
      location: `Ship Hold ${shipId}`,
      assigned_ship: shipId,
      assigned_vehicle: null,
      destination_warehouse: cType === 'Reefer' ? 'WH-02' : 'WH-01',
      status: 'WAITING QUEUE',
      eta_delivery: req.eta,
      temperature_c: temp,
      condition_status: cType === 'Reefer' ? `Nominal (${temp}°C)` : 'Normal',
      delayed: 0,
    });
    addAlert(state, `New Ship Registered: ${shipId}`, `${req.name} (${req.cargo_quantity} containers, ${req.priority} priority) queued for berth recommendation.`, 'Info', 'Ship & Dock');
    saveRawState(state);
    return buildPayload(state);
  },

  allocateBundle: (req) => {
    const state = loadRawState();
    const ship = state.ships.find((s) => s.id === req.ship_id);
    const dock = state.docks.find((d) => d.id === req.dock_id);
    if (ship && dock && dock.status !== 'Under Maintenance') {
      ship.status = 'Docked';
      ship.assigned_dock = req.dock_id;
      ship.delay_minutes = 0;
      dock.status = 'Occupied';
      dock.current_ship_id = req.ship_id;
      if (req.crane_id) {
        const c = state.cranes.find((x) => x.id === req.crane_id);
        if (c) { c.status = 'Active'; c.assigned_dock = req.dock_id; c.assigned_ship = req.ship_id; c.workload = Math.min(95, c.workload + 45); }
      }
      if (req.vehicle_id) {
        const v = state.vehicles.find((x) => x.id === req.vehicle_id);
        if (v) { v.availability = 'Assigned'; v.location = `Berth ${req.dock_id}`; v.assigned_driver = req.driver_id || v.assigned_driver; v.workload = Math.min(90, v.workload + 40); }
      }
      if (req.driver_id) {
        const d = state.drivers.find((x) => x.id === req.driver_id);
        if (d) { d.availability = 'Assigned'; d.assigned_vehicle = req.vehicle_id || d.assigned_vehicle; d.current_trip = `Berth ${req.dock_id} Shuttle`; }
      }
      state.containers.forEach((cont) => {
        if (cont.assigned_ship === req.ship_id && cont.status === 'WAITING QUEUE') {
          cont.status = 'ALLOCATED';
          cont.location = `Berth ${req.dock_id}`;
          cont.assigned_vehicle = req.vehicle_id || cont.assigned_vehicle;
        }
      });
      addAlert(state, `Berth & Resource Bundle Allocated (${req.ship_id})`, `${req.ship_id} berthed at ${req.dock_id} with Crane ${req.crane_id || 'Auto'}, Vehicle ${req.vehicle_id || 'Auto'}.`, 'Info', 'Resource Allocation');
      saveRawState(state);
    }
    return buildPayload(state);
  },

  advanceContainer: (containerId, targetWarehouse = null) => {
    const stages = ['WAITING QUEUE', 'ALLOCATED', 'LOADING SLOT', 'IN TRANSIT', 'DELIVERED'];
    const state = loadRawState();
    const cont = state.containers.find((c) => c.id === containerId);
    if (cont) {
      const idx = stages.indexOf(cont.status);
      if (idx >= 0 && idx < stages.length - 1) {
        const next = stages[idx + 1];
        const dest = targetWarehouse || cont.destination_warehouse || 'WH-02';
        cont.status = next;
        cont.destination_warehouse = dest;
        cont.delayed = 0;
        if (next === 'ALLOCATED') cont.location = `Berth ${cont.assigned_ship || 'D-01'}`;
        else if (next === 'LOADING SLOT') cont.location = 'Quay Apron Slot 2';
        else if (next === 'IN TRANSIT') cont.location = 'Yard Haulage Corridor';
        else if (next === 'DELIVERED') {
          cont.location = dest;
          const wh = state.warehouses.find((w) => w.id === dest);
          if (wh) wh.occupied = Math.min(wh.capacity, wh.occupied + 15);
        }
        saveRawState(state);
      }
    }
    return buildPayload(state);
  },

  refuelVehicle: (vehicleId) => {
    const state = loadRawState();
    const v = state.vehicles.find((x) => x.id === vehicleId);
    if (v) {
      v.fuel_level = 98;
      addAlert(state, `Vehicle ${vehicleId} Refueled`, `${vehicleId} refueled to 98% and cleared for heavy haulage.`, 'Info', 'Fleet');
      saveRawState(state);
    }
    return buildPayload(state);
  },

  toggleCrane: (craneId) => {
    const state = loadRawState();
    const c = state.cranes.find((x) => x.id === craneId);
    if (c) {
      const newStatus = c.status === 'Offline' || c.status === 'Maintenance' ? 'Idle' : 'Offline';
      c.status = newStatus;
      addAlert(state, `Crane ${craneId} ${newStatus}`, `Crane ${craneId} switched to ${newStatus}.`, newStatus === 'Offline' ? 'Critical' : 'Info', 'Equipment');
      saveRawState(state);
    }
    return buildPayload(state);
  },

  executeDispatch: (dispatchId) => {
    const state = loadRawState();
    const dp = state.dispatches.find((x) => x.id === dispatchId);
    if (dp) {
      dp.gate_pass_status = 'Cleared';
      dp.delivery_status = 'Dispatched';
      const cIds = dp.container_ids.split(',').map((s) => s.trim()).filter(Boolean);
      const wh = state.warehouses.find((w) => w.id === dp.warehouse_id);
      if (wh) wh.occupied = Math.max(0, wh.occupied - cIds.length * 25);
      cIds.forEach((cid) => {
        const cont = state.containers.find((c) => c.id === cid);
        if (cont) { cont.status = 'DELIVERED'; cont.location = 'Dispatched Outbound'; cont.delayed = 0; }
      });
      addAlert(state, `Dispatch ${dispatchId} Cleared & Departed`, `${dp.mode} dispatch ${dispatchId} cleared gate (${cIds.length} containers released from ${dp.warehouse_id}).`, 'Info', 'Dispatch');
      saveRawState(state);
    }
    return buildPayload(state);
  },

  simulateRipple: (scenarioType, targetId = null, applyToLive = true) => {
    const state = loadRawState();
    if (applyToLive) {
      if (scenarioType === 'crane_failure') {
        const cid = targetId || 'C-02';
        const c = state.cranes.find((x) => x.id === cid);
        if (c) { c.status = 'Offline'; c.workload = 0; }
        const s = state.ships.find((x) => x.id === 'SH-101');
        if (s) { s.status = 'Delayed'; s.delay_minutes = 95; }
        state.containers.forEach((ct) => { if (ct.assigned_ship === 'SH-101' && ct.status !== 'DELIVERED') ct.delayed = 1; });
        const d = state.dispatches.find((x) => x.id === 'DSP-04');
        if (d) d.delivery_status = 'Delayed';
        addAlert(state, `DISRUPTION: Crane ${cid} Offline`, `Ripple impact detected across SH-101, CONT-1024, V-05, and DSP-04.`, 'Critical', 'Ripple Engine');
      } else if (scenarioType === 'warehouse_congestion') {
        const w = state.warehouses.find((x) => x.id === 'WH-03');
        if (w) w.occupied = w.capacity;
        state.containers.forEach((ct) => { if (ct.destination_warehouse === 'WH-03') ct.delayed = 1; });
        state.dispatches.forEach((dp) => { if (dp.warehouse_id === 'WH-03') dp.delivery_status = 'Delayed'; });
        addAlert(state, 'DISRUPTION: WH-03 Saturated (100%)', 'Intake locked at Yard C; downstream dispatch DSP-06 impacted.', 'Critical', 'Ripple Engine');
      } else if (scenarioType === 'vehicle_shortage') {
        state.vehicles.forEach((v) => { if (v.id === 'V-01' || v.id === 'V-03') v.availability = 'Maintenance'; });
        state.containers.forEach((ct) => { if (ct.id === 'CONT-1021' || ct.id === 'CONT-1025') ct.delayed = 1; });
        addAlert(state, 'DISRUPTION: Fleet Shortage (V-01, V-03)', 'Apron haulage capacity dropped; crane cycles throttled.', 'Critical', 'Ripple Engine');
      } else if (scenarioType === 'sudden_arrival') {
        if (!state.ships.some((s) => s.id === 'SH-105')) {
          state.ships.push({ id: 'SH-105', name: 'MV Emerald Titan', eta: 'Immediate (Peak)', cargo_quantity: 520, cargo_type: 'Mixed & Reefer', priority: 'High', status: 'Incoming', assigned_dock: null, turnaround_hours: 15.0, delay_minutes: 20 });
        }
        addAlert(state, 'DISRUPTION: Sudden Arrival SH-105', 'Unscheduled 520 TEU vessel entered approach channel.', 'Critical', 'Ripple Engine');
      } else {
        const s = state.ships.find((x) => x.id === 'SH-102');
        if (s) { s.status = 'Delayed'; s.delay_minutes = 120; }
        addAlert(state, 'DISRUPTION: Ship SH-102 Delayed (+120m)', 'Berth schedule collision detected at D-02.', 'Warning', 'Ripple Engine');
      }
      saveRawState(state);
    }
    return { analysis: analyzeRippleEffect(state, scenarioType, targetId), state: buildPayload(state) };
  },

  recoverRipple: (scenarioType, targetId = null) => {
    const state = loadRawState();
    const analysis = analyzeRippleEffect(state, scenarioType, targetId);
    if (scenarioType === 'crane_failure') {
      const bc = analysis.recovery_steps.find((s) => s.type === 'reassign_crane')?.target || 'C-03';
      const bv = analysis.recovery_steps.find((s) => s.type === 'reassign_vehicle')?.target || 'V-04';
      const c = state.cranes.find((x) => x.id === bc);
      if (c) { c.status = 'Active'; c.assigned_dock = 'D-01'; c.assigned_ship = 'SH-101'; c.workload = 70; }
      const s = state.ships.find((x) => x.id === 'SH-101');
      if (s) { s.status = 'Docked'; s.delay_minutes = 15; }
      state.containers.forEach((ct) => { if (ct.assigned_ship === 'SH-101' && ct.status !== 'DELIVERED') { ct.delayed = 0; ct.assigned_vehicle = bv; } });
      const v = state.vehicles.find((x) => x.id === bv);
      if (v) { v.availability = 'Assigned'; v.location = 'Berth D-01'; }
      const d = state.dispatches.find((x) => x.id === 'DSP-04');
      if (d) { d.delivery_status = 'Scheduled'; d.gate_pass_status = 'Issued'; }
      addAlert(state, 'RECOVERY EXECUTED: Crane Reassigned', `Backup Crane ${bc} & ${bv} deployed to D-01. SH-101 & DSP-04 stabilized.`, 'Info', 'Ripple Engine');
    } else if (scenarioType === 'warehouse_congestion') {
      const w3 = state.warehouses.find((w) => w.id === 'WH-03');
      const w2 = state.warehouses.find((w) => w.id === 'WH-02');
      if (w3) w3.occupied = 480;
      if (w2) w2.occupied = Math.min(w2.capacity, w2.occupied + 90);
      state.containers.forEach((ct) => { if (ct.destination_warehouse === 'WH-03' && ct.status !== 'DELIVERED') { ct.destination_warehouse = 'WH-02'; ct.delayed = 0; } });
      const d = state.dispatches.find((x) => x.id === 'DSP-06');
      if (d) { d.delivery_status = 'Ready'; d.gate_pass_status = 'Cleared'; }
      addAlert(state, 'RECOVERY EXECUTED: Overflow Rerouted to WH-02', 'WH-03 relieved to 80%; Yard C & DSP-06 unblocked.', 'Info', 'Ripple Engine');
    } else if (scenarioType === 'vehicle_shortage') {
      state.vehicles.forEach((v) => { if (v.id === 'V-02' || v.id === 'V-04') { v.availability = 'Assigned'; v.location = 'Berth D-01'; } });
      const dr = state.drivers.find((x) => x.id === 'DR-05');
      if (dr) { dr.availability = 'Assigned'; dr.assigned_vehicle = 'V-02'; dr.current_trip = 'Berth D-01 Shuttle'; }
      state.containers.forEach((ct) => { if (ct.id === 'CONT-1021' || ct.id === 'CONT-1025') ct.delayed = 0; });
      addAlert(state, 'RECOVERY EXECUTED: AGV V-04 & V-02 Deployed', 'Backup tractors & Driver DR-05 cleared berth apron backlog.', 'Info', 'Ripple Engine');
    } else {
      const d2 = state.docks.find((x) => x.id === 'D-02');
      if (d2) { d2.status = 'Occupied'; d2.current_ship_id = 'SH-102'; }
      const s2 = state.ships.find((x) => x.id === 'SH-102');
      if (s2) { s2.status = 'Docked'; s2.assigned_dock = 'D-02'; s2.delay_minutes = 10; }
      const c3 = state.cranes.find((x) => x.id === 'C-03');
      if (c3) { c3.status = 'Active'; c3.assigned_ship = 'SH-102'; c3.workload = 65; }
      const d5 = state.dispatches.find((x) => x.id === 'DSP-05');
      if (d5) { d5.delivery_status = 'Dispatched'; d5.gate_pass_status = 'Cleared'; }
      addAlert(state, 'RECOVERY EXECUTED: Berth & Rail Re-sequenced', 'D-02/C-03 allocated & Rail DSP-05 cleared to absorb surge.', 'Info', 'Ripple Engine');
    }
    state.alerts.forEach((a) => { if (a.severity === 'Critical' && a.module === 'Ripple Engine') a.resolved = 1; });
    saveRawState(state);
    return { analysis, state: buildPayload(state) };
  },

  runWhatIf: (params) => {
    const state = loadRawState();
    const base = computeKpis(state);
    const cranes_down = Number(params.cranes_down || 0);
    const extra_ships = Number(params.extra_ships || 0);
    const vehicle_shortage_pct = Number(params.vehicle_shortage_pct || 0);
    const warehouse_surge_pct = Number(params.warehouse_surge_pct || 0);
    const ship_delay_mins = Number(params.ship_delay_mins || 0);

    const sim_stress = Math.min(100, Math.round(base.port_stress_score + cranes_down * 14 + extra_ships * 9 + vehicle_shortage_pct * 0.35 + warehouse_surge_pct * 0.45 + (ship_delay_mins / 30) * 4));
    const sim_turnaround = round1(base.ship_turnaround_hours + cranes_down * 1.4 + extra_ships * 1.1 + (ship_delay_mins / 60) * 0.8 + vehicle_shortage_pct * 0.03);
    const sim_wait = round1(base.container_waiting_mins + cranes_down * 22 + extra_ships * 15 + vehicle_shortage_pct * 0.9 + warehouse_surge_pct * 0.7);
    const sim_wh_util = Math.min(100.0, round1(base.warehouse_utilization + warehouse_surge_pct + extra_ships * 4.5));
    const sim_crane_util = Math.min(100.0, round1(base.crane_utilization_pct + cranes_down * 18 + extra_ships * 11));

    const mit_stress = Math.max(18, Math.round(sim_stress - (sim_stress - base.port_stress_score) * 0.68));
    const mit_turnaround = round1(base.ship_turnaround_hours + (sim_turnaround - base.ship_turnaround_hours) * 0.30);
    const mit_wait = round1(base.container_waiting_mins + (sim_wait - base.container_waiting_mins) * 0.28);
    const mit_wh_util = Math.max(base.warehouse_utilization, round1(sim_wh_util - 8.5));

    const mitigation_actions = [];
    if (cranes_down > 0) mitigation_actions.push('Rebalance remaining active cranes across high-priority berths using weighted health/distance scoring.');
    if (extra_ships > 0) mitigation_actions.push('Pre-allocate Dock D-02 & D-03 and stagger container offload slots to prevent apron gridlock.');
    if (vehicle_shortage_pct > 0) mitigation_actions.push('Activate AGV V-04 continuous loop and prioritize Rail Dispatch DSP-05 to cut tractor trips.');
    if (warehouse_surge_pct > 0) mitigation_actions.push('Divert standard cargo intake to WH-02 & expedite cleared gate passes to release yard bays.');
    if (ship_delay_mins > 0) mitigation_actions.push('Shift berth window dynamically and pull forward ready containers from Yard A/B.');
    if (!mitigation_actions.length) mitigation_actions.push('Port operating within nominal envelope. No emergency mitigation required.');

    return {
      inputs: { cranes_down, extra_ships, vehicle_shortage_pct, warehouse_surge_pct, ship_delay_mins },
      current: { port_stress_score: base.port_stress_score, ship_turnaround_hours: base.ship_turnaround_hours, container_waiting_mins: base.container_waiting_mins, warehouse_utilization: base.warehouse_utilization, crane_utilization_pct: base.crane_utilization_pct },
      simulated: { port_stress_score: sim_stress, ship_turnaround_hours: sim_turnaround, container_waiting_mins: sim_wait, warehouse_utilization: sim_wh_util, crane_utilization_pct: sim_crane_util },
      ai_mitigated: { port_stress_score: mit_stress, ship_turnaround_hours: mit_turnaround, container_waiting_mins: mit_wait, warehouse_utilization: mit_wh_util, crane_utilization_pct: Math.max(base.crane_utilization_pct, sim_crane_util - 9.0) },
      mitigation_actions,
    };
  },

  resolveAlert: (alertId) => {
    const state = loadRawState();
    const a = state.alerts.find((x) => x.id === alertId);
    if (a) { a.resolved = 1; saveRawState(state); }
    return buildPayload(state);
  },
};
