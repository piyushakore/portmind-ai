from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from database import fetch_all_state, get_connection, init_db
from engine import (
    analyze_ripple_effect,
    compute_dispatch_recommendations,
    compute_equipment_risks,
    compute_kpis,
    compute_predictive_insights,
    compute_warehouse_recommendations,
    recommend_dock_for_ship,
    score_cranes,
    score_drivers,
    score_vehicles,
    simulate_what_if,
)

init_db(force_reset=False)

app = FastAPI(title="PORTMIND AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ShipCreate(BaseModel):
    id: Optional[str] = None
    name: str
    eta: str
    cargo_quantity: int
    cargo_type: str
    priority: str = "High"


class AllocateBundleRequest(BaseModel):
    ship_id: str
    dock_id: str
    crane_id: Optional[str] = None
    vehicle_id: Optional[str] = None
    driver_id: Optional[str] = None


class ContainerAdvanceRequest(BaseModel):
    container_id: str
    target_warehouse: Optional[str] = None


class DisruptionRequest(BaseModel):
    scenario_type: str
    target_id: Optional[str] = None
    apply_to_live: bool = True


class RecoverRequest(BaseModel):
    scenario_type: str
    target_id: Optional[str] = None


class WhatIfRequest(BaseModel):
    cranes_down: int = 0
    extra_ships: int = 0
    vehicle_shortage_pct: int = 0
    warehouse_surge_pct: int = 0
    ship_delay_mins: int = 0


def add_alert(conn, title: str, message: str, severity: str, module: str) -> None:
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) FROM alerts")
    cnt = cur.fetchone()[0] + 1
    alert_id = f"ALT-{cnt:02d}-{datetime.now().strftime('%H%M%S')}"
    ts = datetime.now().strftime("%H:%M")
    cur.execute(
        "INSERT INTO alerts VALUES (?, ?, ?, ?, ?, ?, 0)",
        (alert_id, title, message, severity, module, ts),
    )


def build_full_payload() -> Dict[str, Any]:
    state = fetch_all_state()
    kpis = compute_kpis(state)
    wh_info = compute_warehouse_recommendations(state)
    risks = compute_equipment_risks(state)
    dispatch_info = compute_dispatch_recommendations(state)
    predictive = compute_predictive_insights(state)

    # Compute dock & resource recommendations for incoming ships
    incoming_recs = {}
    for s in state["ships"]:
        if s["status"] == "Incoming":
            incoming_recs[s["id"]] = recommend_dock_for_ship(state, s)

    # Also provide general smart allocation rankings
    general_rankings = {
        "cranes": score_cranes(state["cranes"], "D-02", "Standard"),
        "vehicles": score_vehicles(state["vehicles"]),
        "drivers": score_drivers(state["drivers"]),
    }

    return {
        **state,
        "kpis": kpis,
        "warehouses_enriched": wh_info["warehouses"],
        "warehouse_warnings": wh_info["warnings"],
        "recommended_overflow_target": wh_info["recommended_overflow_target"],
        "equipment_risks": risks,
        "dispatch_info": dispatch_info,
        "predictive": predictive,
        "incoming_recommendations": incoming_recs,
        "resource_rankings": general_rankings,
    }


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "PORTMIND AI"}


@app.get("/api/state")
def get_state():
    return build_full_payload()


@app.post("/api/reset")
def reset_state():
    init_db(force_reset=True)
    return build_full_payload()


@app.post("/api/ships")
def register_ship(req: ShipCreate):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) FROM ships")
    count = cur.fetchone()[0] + 1
    ship_id = req.id.strip() if req.id and req.id.strip() else f"SH-{100 + count}"

    cur.execute("SELECT id FROM ships WHERE id = ?", (ship_id,))
    if cur.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail=f"Ship {ship_id} already exists")

    turnaround = round(max(6.0, req.cargo_quantity / 38.0), 1)
    cur.execute(
        "INSERT INTO ships VALUES (?, ?, ?, ?, ?, ?, 'Incoming', NULL, ?, 0)",
        (ship_id, req.name, req.eta, req.cargo_quantity, req.cargo_type, req.priority, turnaround),
    )

    # Create a tracking container batch item for the newly arrived ship
    cur.execute("SELECT COUNT(*) FROM containers")
    c_cnt = cur.fetchone()[0] + 1
    cont_id = f"CONT-{1030 + c_cnt}"
    c_type = "Reefer" if "Reefer" in req.cargo_type or "Pharma" in req.cargo_type else "Standard"
    temp = -18.5 if c_type == "Reefer" else 20.5
    cond = f"Nominal ({temp}°C)" if c_type == "Reefer" else "Normal"
    dest_wh = "WH-02" if c_type == "Reefer" else "WH-01"
    cur.execute(
        "INSERT INTO containers VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, 'WAITING QUEUE', ?, ?, ?, 0)",
        (
            cont_id,
            f"BOL-{99500 + c_cnt}",
            f"BK-{7800 + c_cnt}",
            c_type,
            req.priority,
            f"Ship Hold {ship_id}",
            ship_id,
            dest_wh,
            req.eta,
            temp,
            cond,
        ),
    )

    add_alert(
        conn,
        f"New Ship Registered: {ship_id}",
        f"{req.name} ({req.cargo_quantity} containers, {req.priority} priority) queued for berth recommendation.",
        "Info",
        "Ship & Dock",
    )
    conn.commit()
    conn.close()
    return build_full_payload()


@app.post("/api/allocate")
def allocate_ship_bundle(req: AllocateBundleRequest):
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("SELECT * FROM ships WHERE id = ?", (req.ship_id,))
    ship = cur.fetchone()
    if not ship:
        conn.close()
        raise HTTPException(status_code=404, detail="Ship not found")

    cur.execute("SELECT * FROM docks WHERE id = ?", (req.dock_id,))
    dock = cur.fetchone()
    if not dock or dock["status"] == "Under Maintenance":
        conn.close()
        raise HTTPException(status_code=400, detail="Selected dock is unavailable or under maintenance")

    # Update ship and dock
    cur.execute(
        "UPDATE ships SET status = 'Docked', assigned_dock = ?, delay_minutes = 0 WHERE id = ?",
        (req.dock_id, req.ship_id),
    )
    cur.execute(
        "UPDATE docks SET status = 'Occupied', current_ship_id = ? WHERE id = ?",
        (req.ship_id, req.dock_id),
    )

    if req.crane_id:
        cur.execute(
            "UPDATE cranes SET status = 'Active', assigned_dock = ?, assigned_ship = ?, workload = MIN(95, workload + 45) WHERE id = ?",
            (req.dock_id, req.ship_id, req.crane_id),
        )
    if req.vehicle_id:
        cur.execute(
            "UPDATE vehicles SET availability = 'Assigned', location = ?, assigned_driver = COALESCE(?, assigned_driver), workload = MIN(90, workload + 40) WHERE id = ?",
            (f"Berth {req.dock_id}", req.driver_id, req.vehicle_id),
        )
    if req.driver_id:
        cur.execute(
            "UPDATE drivers SET availability = 'Assigned', assigned_vehicle = COALESCE(?, assigned_vehicle), current_trip = ? WHERE id = ?",
            (req.vehicle_id, f"Berth {req.dock_id} Shuttle", req.driver_id),
        )

    # Advance ship's waiting containers to ALLOCATED
    cur.execute(
        "UPDATE containers SET status = 'ALLOCATED', location = ?, assigned_vehicle = COALESCE(?, assigned_vehicle) WHERE assigned_ship = ? AND status = 'WAITING QUEUE'",
        (f"Berth {req.dock_id}", req.vehicle_id, req.ship_id),
    )

    add_alert(
        conn,
        f"Berth & Resource Bundle Allocated ({req.ship_id})",
        f"{req.ship_id} berthed at {req.dock_id} with Crane {req.crane_id or 'Auto'}, Vehicle {req.vehicle_id or 'Auto'}, Driver {req.driver_id or 'Auto'}.",
        "Info",
        "Resource Allocation",
    )
    conn.commit()
    conn.close()
    return build_full_payload()


@app.post("/api/containers/advance")
def advance_container(req: ContainerAdvanceRequest):
    stages = ["WAITING QUEUE", "ALLOCATED", "LOADING SLOT", "IN TRANSIT", "DELIVERED"]
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM containers WHERE id = ?", (req.container_id,))
    cont = cur.fetchone()
    if not cont:
        conn.close()
        raise HTTPException(status_code=404, detail="Container not found")

    curr_idx = stages.index(cont["status"]) if cont["status"] in stages else 0
    if curr_idx >= len(stages) - 1:
        conn.close()
        return build_full_payload()

    next_stage = stages[curr_idx + 1]
    dest_wh = req.target_warehouse or cont["destination_warehouse"] or "WH-02"
    new_loc = cont["location"]
    if next_stage == "ALLOCATED":
        new_loc = f"Berth {cont['assigned_ship'] or 'D-01'}"
    elif next_stage == "LOADING SLOT":
        new_loc = "Quay Apron Slot 2"
    elif next_stage == "IN TRANSIT":
        new_loc = "Yard Haulage Corridor"
    elif next_stage == "DELIVERED":
        new_loc = dest_wh
        cur.execute(
            "UPDATE warehouses SET occupied = MIN(capacity, occupied + 15) WHERE id = ?",
            (dest_wh,),
        )

    cur.execute(
        "UPDATE containers SET status = ?, location = ?, destination_warehouse = ?, delayed = 0 WHERE id = ?",
        (next_stage, new_loc, dest_wh, req.container_id),
    )
    conn.commit()
    conn.close()
    return build_full_payload()


@app.post("/api/vehicles/{vehicle_id}/refuel")
def refuel_vehicle(vehicle_id: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("UPDATE vehicles SET fuel_level = 98 WHERE id = ?", (vehicle_id,))
    add_alert(conn, f"Vehicle {vehicle_id} Refueled", f"{vehicle_id} refueled to 98% and cleared for heavy haulage.", "Info", "Fleet")
    conn.commit()
    conn.close()
    return build_full_payload()


@app.post("/api/cranes/{crane_id}/toggle")
def toggle_crane(crane_id: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM cranes WHERE id = ?", (crane_id,))
    crane = cur.fetchone()
    if not crane:
        conn.close()
        raise HTTPException(status_code=404, detail="Crane not found")

    new_status = "Idle" if crane["status"] in ("Offline", "Maintenance") else "Offline"
    cur.execute("UPDATE cranes SET status = ? WHERE id = ?", (new_status, crane_id))
    if new_status == "Offline":
        add_alert(conn, f"Crane {crane_id} Offline", f"Crane {crane_id} switched to Offline. Ripple analysis recommended.", "Critical", "Equipment")
    else:
        add_alert(conn, f"Crane {crane_id} Restored", f"Crane {crane_id} restored to Idle standby.", "Info", "Equipment")
    conn.commit()
    conn.close()
    return build_full_payload()


@app.post("/api/dispatches/{dispatch_id}/execute")
def execute_dispatch(dispatch_id: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM dispatches WHERE id = ?", (dispatch_id,))
    dp = cur.fetchone()
    if not dp:
        conn.close()
        raise HTTPException(status_code=404, detail="Dispatch not found")

    cur.execute(
        "UPDATE dispatches SET gate_pass_status = 'Cleared', delivery_status = 'Dispatched' WHERE id = ?",
        (dispatch_id,),
    )
    # Free warehouse space for dispatched containers
    c_ids = [c.strip() for c in dp["container_ids"].split(",") if c.strip()]
    cur.execute(
        "UPDATE warehouses SET occupied = MAX(0, occupied - ?) WHERE id = ?",
        (len(c_ids) * 25, dp["warehouse_id"]),
    )
    for cid in c_ids:
        cur.execute("UPDATE containers SET status = 'DELIVERED', location = 'Dispatched Outbound', delayed = 0 WHERE id = ?", (cid,))

    add_alert(
        conn,
        f"Dispatch {dispatch_id} Cleared & Departed",
        f"{dp['mode']} dispatch {dispatch_id} cleared gate ({len(c_ids)} containers released from {dp['warehouse_id']}).",
        "Info",
        "Dispatch",
    )
    conn.commit()
    conn.close()
    return build_full_payload()


@app.post("/api/ripple/simulate")
def simulate_ripple(req: DisruptionRequest):
    conn = get_connection()
    cur = conn.cursor()

    if req.apply_to_live:
        if req.scenario_type == "crane_failure":
            cid = req.target_id or "C-02"
            cur.execute("UPDATE cranes SET status = 'Offline', workload = 0 WHERE id = ?", (cid,))
            cur.execute("UPDATE ships SET status = 'Delayed', delay_minutes = 95 WHERE id = 'SH-101'")
            cur.execute("UPDATE containers SET delayed = 1 WHERE assigned_ship = 'SH-101' AND status != 'DELIVERED'")
            cur.execute("UPDATE dispatches SET delivery_status = 'Delayed' WHERE id = 'DSP-04'")
            add_alert(conn, f"DISRUPTION: Crane {cid} Offline", f"Ripple impact detected across SH-101, CONT-1024, V-05, and DSP-04.", "Critical", "Ripple Engine")
        elif req.scenario_type == "warehouse_congestion":
            cur.execute("UPDATE warehouses SET occupied = capacity WHERE id = 'WH-03'")
            cur.execute("UPDATE containers SET delayed = 1 WHERE destination_warehouse = 'WH-03'")
            cur.execute("UPDATE dispatches SET delivery_status = 'Delayed' WHERE warehouse_id = 'WH-03'")
            add_alert(conn, "DISRUPTION: WH-03 Saturated (100%)", "Intake locked at Yard C; downstream dispatch DSP-06 impacted.", "Critical", "Ripple Engine")
        elif req.scenario_type == "vehicle_shortage":
            cur.execute("UPDATE vehicles SET availability = 'Maintenance' WHERE id IN ('V-01', 'V-03')")
            cur.execute("UPDATE containers SET delayed = 1 WHERE id IN ('CONT-1021', 'CONT-1025')")
            add_alert(conn, "DISRUPTION: Fleet Shortage (V-01, V-03)", "Apron haulage capacity dropped; crane cycles throttled.", "Critical", "Ripple Engine")
        elif req.scenario_type in ("ship_delay", "sudden_arrival"):
            if req.scenario_type == "sudden_arrival":
                cur.execute("SELECT id FROM ships WHERE id = 'SH-105'")
                if not cur.fetchone():
                    cur.execute("INSERT INTO ships VALUES ('SH-105', 'MV Emerald Titan', 'Immediate (Peak)', 520, 'Mixed & Reefer', 'High', 'Incoming', NULL, 15.0, 20)")
                add_alert(conn, "DISRUPTION: Sudden Arrival SH-105", "Unscheduled 520 TEU vessel entered approach channel.", "Critical", "Ripple Engine")
            else:
                cur.execute("UPDATE ships SET status = 'Delayed', delay_minutes = 120 WHERE id = 'SH-102'")
                add_alert(conn, "DISRUPTION: Ship SH-102 Delayed (+120m)", "Berth schedule collision detected at D-02.", "Warning", "Ripple Engine")
        conn.commit()
    conn.close()

    state = fetch_all_state()
    analysis = analyze_ripple_effect(state, req.scenario_type, req.target_id)
    return {"analysis": analysis, "state": build_full_payload()}


@app.post("/api/ripple/recover")
def recover_from_ripple(req: RecoverRequest):
    state = fetch_all_state()
    analysis = analyze_ripple_effect(state, req.scenario_type, req.target_id)

    conn = get_connection()
    cur = conn.cursor()

    if req.scenario_type == "crane_failure":
        # Reassign top backup crane (e.g. C-03) to D-01 / SH-101
        backup_crane = next((s["target"] for s in analysis["recovery_steps"] if s["type"] == "reassign_crane"), "C-03")
        backup_veh = next((s["target"] for s in analysis["recovery_steps"] if s["type"] == "reassign_vehicle"), "V-04")
        cur.execute("UPDATE cranes SET status = 'Active', assigned_dock = 'D-01', assigned_ship = 'SH-101', workload = 70 WHERE id = ?", (backup_crane,))
        cur.execute("UPDATE ships SET status = 'Docked', delay_minutes = 15 WHERE id = 'SH-101'")
        cur.execute("UPDATE containers SET delayed = 0, assigned_vehicle = ? WHERE assigned_ship = 'SH-101' AND status != 'DELIVERED'", (backup_veh,))
        cur.execute("UPDATE vehicles SET availability = 'Assigned', location = 'Berth D-01' WHERE id = ?", (backup_veh,))
        cur.execute("UPDATE dispatches SET delivery_status = 'Scheduled', gate_pass_status = 'Issued' WHERE id = 'DSP-04'")
        add_alert(conn, "RECOVERY EXECUTED: Crane Reassigned", f"Backup Crane {backup_crane} & {backup_veh} deployed to D-01. SH-101 & DSP-04 stabilized.", "Info", "Ripple Engine")

    elif req.scenario_type == "warehouse_congestion":
        cur.execute("UPDATE warehouses SET occupied = 480 WHERE id = 'WH-03'")
        cur.execute("UPDATE warehouses SET occupied = MIN(capacity, occupied + 90) WHERE id = 'WH-02'")
        cur.execute("UPDATE containers SET destination_warehouse = 'WH-02', delayed = 0 WHERE destination_warehouse = 'WH-03' AND status != 'DELIVERED'")
        cur.execute("UPDATE dispatches SET delivery_status = 'Ready', gate_pass_status = 'Cleared' WHERE id = 'DSP-06'")
        add_alert(conn, "RECOVERY EXECUTED: Overflow Rerouted to WH-02", "WH-03 relieved to 80%; Yard C & DSP-06 unblocked.", "Info", "Ripple Engine")

    elif req.scenario_type == "vehicle_shortage":
        cur.execute("UPDATE vehicles SET availability = 'Assigned', location = 'Berth D-01' WHERE id IN ('V-02', 'V-04')")
        cur.execute("UPDATE drivers SET availability = 'Assigned', assigned_vehicle = 'V-02', current_trip = 'Berth D-01 Shuttle' WHERE id = 'DR-05'")
        cur.execute("UPDATE containers SET delayed = 0 WHERE id IN ('CONT-1021', 'CONT-1025')")
        add_alert(conn, "RECOVERY EXECUTED: AGV V-04 & V-02 Deployed", "Backup tractors & Driver DR-05 cleared berth apron backlog.", "Info", "Ripple Engine")

    else:
        cur.execute("UPDATE docks SET status = 'Occupied', current_ship_id = 'SH-102' WHERE id = 'D-02'")
        cur.execute("UPDATE ships SET status = 'Docked', assigned_dock = 'D-02', delay_minutes = 10 WHERE id = 'SH-102'")
        cur.execute("UPDATE cranes SET status = 'Active', assigned_ship = 'SH-102', workload = 65 WHERE id = 'C-03'")
        cur.execute("UPDATE dispatches SET delivery_status = 'Dispatched', gate_pass_status = 'Cleared' WHERE id = 'DSP-05'")
        add_alert(conn, "RECOVERY EXECUTED: Berth & Rail Re-sequenced", "D-02/C-03 allocated & Rail DSP-05 cleared to absorb surge.", "Info", "Ripple Engine")

    # Resolve critical alerts
    cur.execute("UPDATE alerts SET resolved = 1 WHERE severity = 'Critical' AND module = 'Ripple Engine'")
    conn.commit()
    conn.close()
    return {"analysis": analysis, "state": build_full_payload()}


@app.post("/api/what-if")
def run_what_if(req: WhatIfRequest):
    state = fetch_all_state()
    return simulate_what_if(state, req.model_dump())


@app.post("/api/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("UPDATE alerts SET resolved = 1 WHERE id = ?", (alert_id,))
    conn.commit()
    conn.close()
    return build_full_payload()


DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST_DIR.exists():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api"):
            raise HTTPException(status_code=404, detail="Not found")
        target = DIST_DIR / full_path
        if full_path and target.exists() and target.is_file():
            return FileResponse(str(target))
        return FileResponse(str(DIST_DIR / "index.html"))

