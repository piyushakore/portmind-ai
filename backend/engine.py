from typing import Any, Dict, List, Optional


def compute_kpis(state: Dict[str, Any]) -> Dict[str, Any]:
    docks = state["docks"]
    ships = state["ships"]
    cranes = state["cranes"]
    vehicles = state["vehicles"]
    drivers = state["drivers"]
    containers = state["containers"]
    warehouses = state["warehouses"]
    dispatches = state["dispatches"]

    total_docks = len(docks)
    occupied_docks = sum(1 for d in docks if d["status"] == "Occupied")
    available_docks = sum(1 for d in docks if d["status"] == "Available")
    maint_docks = sum(1 for d in docks if d["status"] == "Under Maintenance")
    usable_docks = max(1, total_docks - maint_docks)
    dock_occupancy = round((occupied_docks / usable_docks) * 100, 1)

    incoming_ships = sum(1 for s in ships if s["status"] == "Incoming")
    docked_ships = sum(1 for s in ships if s["status"] == "Docked")
    delayed_ships = sum(1 for s in ships if s["delay_minutes"] > 0 or s["status"] == "Delayed")

    active_cranes = sum(1 for c in cranes if c["status"] == "Active")
    idle_cranes = sum(1 for c in cranes if c["status"] == "Idle")
    offline_cranes = sum(1 for c in cranes if c["status"] in ("Offline", "Maintenance"))
    operational_cranes = [c for c in cranes if c["status"] in ("Active", "Idle")]
    crane_utilization = round(
        (sum(c["workload"] for c in operational_cranes) / max(1, len(operational_cranes))), 1
    )

    avail_vehicles = sum(1 for v in vehicles if v["availability"] == "Available")
    op_vehicles = sum(1 for v in vehicles if v["availability"] != "Maintenance")
    fleet_availability = round((op_vehicles / max(1, len(vehicles))) * 100, 1)

    avail_drivers = sum(1 for d in drivers if d["availability"] == "Available")

    waiting_containers = sum(
        1 for c in containers if c["status"] in ("WAITING QUEUE", "ALLOCATED", "LOADING SLOT")
    )
    delayed_shipments = sum(1 for c in containers if c["delayed"] == 1) + sum(
        1 for dp in dispatches if dp["delivery_status"] == "Delayed"
    )

    total_wh_cap = sum(w["capacity"] for w in warehouses)
    total_wh_occ = sum(w["occupied"] for w in warehouses)
    warehouse_utilization = round((total_wh_occ / max(1, total_wh_cap)) * 100, 1)

    avg_turnaround = round(
        sum(s["turnaround_hours"] + (s["delay_minutes"] / 60.0) for s in ships) / max(1, len(ships)),
        1,
    )
    container_wait_mins = round(
        24 + waiting_containers * 8.5 + delayed_shipments * 14 + max(0, offline_cranes) * 22, 1
    )
    fuel_consumption_lph = round(
        sum((18 if v["availability"] == "Assigned" else 4) for v in vehicles if v["availability"] != "Maintenance"),
        1,
    )

    # Port Stress Score (0-100): calculated from dock occupancy, delayed ships/shipments,
    # equipment unavailability, and warehouse capacity.
    equip_unavail_pct = (
        (offline_cranes / max(1, len(cranes))) * 60
        + ((len(vehicles) - op_vehicles) / max(1, len(vehicles))) * 40
    )
    delay_factor = min(100, (delayed_ships * 18) + (delayed_shipments * 10))
    stress_raw = (
        0.30 * dock_occupancy
        + 0.25 * warehouse_utilization
        + 0.25 * delay_factor
        + 0.20 * equip_unavail_pct
    )
    port_stress_score = int(round(max(5, min(100, stress_raw))))

    if port_stress_score <= 30:
        stress_band = "Normal Operations"
    elif port_stress_score <= 60:
        stress_band = "Moderate Congestion"
    elif port_stress_score <= 80:
        stress_band = "High Congestion"
    else:
        stress_band = "Critical Congestion"

    port_health_score = max(0, 100 - int(round(port_stress_score * 0.85)))

    return {
        "incoming_ships": incoming_ships,
        "docked_ships": docked_ships,
        "available_docks": available_docks,
        "occupied_docks": occupied_docks,
        "maintenance_docks": maint_docks,
        "active_cranes": active_cranes,
        "idle_cranes": idle_cranes,
        "offline_cranes": offline_cranes,
        "available_vehicles": avail_vehicles,
        "total_vehicles": len(vehicles),
        "available_drivers": avail_drivers,
        "total_drivers": len(drivers),
        "waiting_containers": waiting_containers,
        "total_containers": len(containers),
        "warehouse_capacity": total_wh_cap,
        "warehouse_occupied": total_wh_occ,
        "warehouse_utilization": warehouse_utilization,
        "delayed_shipments": delayed_shipments,
        "delayed_ships": delayed_ships,
        "port_health_score": port_health_score,
        "port_stress_score": port_stress_score,
        "stress_band": stress_band,
        "ship_turnaround_hours": avg_turnaround,
        "dock_occupancy_pct": dock_occupancy,
        "fleet_availability_pct": fleet_availability,
        "crane_utilization_pct": crane_utilization,
        "container_waiting_mins": container_wait_mins,
        "fuel_consumption_lph": fuel_consumption_lph,
    }


def score_cranes(cranes: List[Dict[str, Any]], dock_id: Optional[str], cargo_type: str = "Standard") -> List[Dict[str, Any]]:
    results = []
    for c in cranes:
        avail_score = 100 if c["status"] == "Idle" else (55 if c["status"] == "Active" else 0)
        health_score = c["health"]
        dist_score = max(10, 100 - (c["distance_score"] * 0.45))
        if dock_id and c["assigned_dock"] == dock_id:
            dist_score = 100
        # For cranes, fuel/power readiness maps to compatibility + energy readiness
        compat = any(k.strip().lower() in cargo_type.lower() for k in c["cargo_compatibility"].split(","))
        fuel_readiness = 95 if compat else 65
        workload_score = max(0, 100 - c["workload"])

        total = round(
            0.30 * avail_score
            + 0.25 * health_score
            + 0.20 * dist_score
            + 0.15 * fuel_readiness
            + 0.10 * workload_score,
            1,
        )
        if c["status"] in ("Offline", "Maintenance"):
            total = 0.0

        reasons = []
        if c["status"] == "Idle":
            reasons.append("Immediately available (Idle)")
        elif c["status"] == "Active":
            reasons.append(f"Currently active on {c['assigned_dock']} (shared capacity)")
        else:
            reasons.append(f"Unavailable ({c['status']})")
        if c["health"] >= 90:
            reasons.append(f"Excellent equipment health ({c['health']}%)")
        elif c["health"] >= 75:
            reasons.append(f"Good equipment health ({c['health']}%)")
        if dock_id and c["assigned_dock"] == dock_id:
            reasons.append(f"Positioned directly at {dock_id}")
        else:
            reasons.append(f"Low transfer distance ({int(c['distance_score'])}m)")
        if c["workload"] <= 30:
            reasons.append(f"Low current workload ({c['workload']}%)")
        if compat:
            reasons.append(f"Certified for {cargo_type}")

        results.append(
            {
                "id": c["id"],
                "name": c["name"],
                "status": c["status"],
                "score": total,
                "breakdown": {
                    "availability": round(avail_score, 1),
                    "health": round(health_score, 1),
                    "distance": round(dist_score, 1),
                    "fuel_or_readiness": round(fuel_readiness, 1),
                    "workload": round(workload_score, 1),
                },
                "reasons": reasons,
            }
        )
    results.sort(key=lambda x: x["score"], reverse=True)
    return results


def score_vehicles(vehicles: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    results = []
    for v in vehicles:
        avail_score = 100 if v["availability"] == "Available" else (35 if v["availability"] == "Assigned" else 0)
        health_score = v["health"]
        dist_score = max(10, 100 - (v["distance_meters"] * 0.22))
        fuel_score = v["fuel_level"]
        workload_score = max(0, 100 - v["workload"])

        total = round(
            0.30 * avail_score
            + 0.25 * health_score
            + 0.20 * dist_score
            + 0.15 * fuel_score
            + 0.10 * workload_score,
            1,
        )
        if v["availability"] == "Maintenance":
            total = 0.0

        reasons = []
        if v["availability"] == "Available":
            reasons.append("Available for immediate dispatch")
        else:
            reasons.append(f"Status: {v['availability']}")
        if v["distance_meters"] <= 120:
            reasons.append(f"Closest staging proximity ({v['distance_meters']}m at {v['location']})")
        else:
            reasons.append(f"Located at {v['location']} ({v['distance_meters']}m)")
        if v["fuel_level"] >= 75:
            reasons.append(f"High fuel reserve ({v['fuel_level']}%)")
        elif v["fuel_level"] < 35:
            reasons.append(f"Warning: Low fuel ({v['fuel_level']}%)")
        if v["health"] >= 88:
            reasons.append(f"Optimal mechanical health ({v['health']}%)")

        results.append(
            {
                "id": v["id"],
                "name": v["vehicle_type"],
                "status": v["availability"],
                "score": total,
                "breakdown": {
                    "availability": round(avail_score, 1),
                    "health": round(health_score, 1),
                    "distance": round(dist_score, 1),
                    "fuel_or_readiness": round(fuel_score, 1),
                    "workload": round(workload_score, 1),
                },
                "reasons": reasons,
            }
        )
    results.sort(key=lambda x: x["score"], reverse=True)
    return results


def score_drivers(drivers: List[Dict[str, Any]], vehicle_type: str = "") -> List[Dict[str, Any]]:
    results = []
    for d in drivers:
        avail_score = 100 if d["availability"] == "Available" else (30 if d["availability"] == "Assigned" else 0)
        duty_score = 100 if d["duty_status"] == "On Duty" else 0
        compat = (not vehicle_type) or (vehicle_type.lower() in d["compatibility"].lower())
        compat_score = 100 if compat else 45
        workload_score = 95 if d["availability"] == "Available" else 35

        total = round(
            0.35 * avail_score + 0.30 * duty_score + 0.20 * compat_score + 0.15 * workload_score,
            1,
        )
        if d["duty_status"] != "On Duty":
            total = 0.0

        reasons = []
        if d["availability"] == "Available":
            reasons.append(f"On duty and available ({d['current_trip']})")
        else:
            reasons.append(f"Currently {d['availability']} ({d['duty_status']})")
        if compat and vehicle_type:
            reasons.append(f"Certified for {vehicle_type}")
        if d["assigned_vehicle"]:
            reasons.append(f"Pre-paired with {d['assigned_vehicle']}")

        results.append(
            {
                "id": d["id"],
                "name": d["name"],
                "status": d["availability"],
                "score": total,
                "breakdown": {
                    "availability": round(avail_score, 1),
                    "health": round(duty_score, 1),
                    "distance": round(compat_score, 1),
                    "fuel_or_readiness": 100 if d["duty_status"] == "On Duty" else 0,
                    "workload": round(workload_score, 1),
                },
                "reasons": reasons,
            }
        )
    results.sort(key=lambda x: x["score"], reverse=True)
    return results


def recommend_dock_for_ship(state: Dict[str, Any], ship: Dict[str, Any]) -> Dict[str, Any]:
    docks = state["docks"]
    cranes = state["cranes"]
    priority_bonus = {"High": 15, "Medium": 8, "Low": 0}.get(ship["priority"], 0)

    candidates = []
    for d in docks:
        if d["status"] == "Under Maintenance":
            candidates.append(
                {
                    "dock_id": d["id"],
                    "name": d["name"],
                    "status": d["status"],
                    "score": 0,
                    "est_wait_mins": 999,
                    "reasons": ["Dock is currently under scheduled maintenance"],
                }
            )
            continue

        avail_score = 100 if d["status"] == "Available" else 20
        cap_fit = 100 if d["max_capacity"] >= ship["cargo_quantity"] else max(30, int(d["max_capacity"] / max(1, ship["cargo_quantity"]) * 100))
        dock_cranes = [c for c in cranes if c["assigned_dock"] == d["id"] and c["status"] != "Offline"]
        crane_score = min(100, len(dock_cranes) * 50 + (sum(c["health"] for c in dock_cranes) / max(1, len(dock_cranes)) if dock_cranes else 0) * 0.4)
        wait_mins = 0 if d["status"] == "Available" else 135
        congestion_score = 95 if d["status"] == "Available" else 25

        score = round(
            0.40 * avail_score + 0.25 * cap_fit + 0.20 * crane_score + 0.15 * congestion_score + priority_bonus * 0.2,
            1,
        )

        reasons = []
        if d["status"] == "Available":
            reasons.append("Berth is immediately available (0 min queue wait)")
        else:
            reasons.append(f"Currently occupied by {d['current_ship_id']} (~{wait_mins} min wait)")
        if d["max_capacity"] >= ship["cargo_quantity"]:
            reasons.append(f"Berth capacity ({d['max_capacity']} TEU) fits {ship['cargo_quantity']} containers")
        else:
            reasons.append(f"Tight berth capacity ({d['max_capacity']} vs {ship['cargo_quantity']} cargo)")
        if dock_cranes:
            reasons.append(f"Equipped with healthy crane(s): {', '.join(c['id'] for c in dock_cranes)}")
        if "Reefer" in ship["cargo_type"] and d["id"] in ("D-02", "D-03"):
            reasons.append("Direct reefer power corridor to Warehouse WH-02")

        candidates.append(
            {
                "dock_id": d["id"],
                "name": d["name"],
                "status": d["status"],
                "score": score,
                "est_wait_mins": wait_mins,
                "reasons": reasons,
            }
        )

    candidates.sort(key=lambda x: x["score"], reverse=True)
    best = candidates[0] if candidates else None

    # Also compute full resource recommendation bundle
    crane_ranks = score_cranes(state["cranes"], best["dock_id"] if best else None, ship["cargo_type"])
    vehicle_ranks = score_vehicles(state["vehicles"])
    best_vehicle = vehicle_ranks[0] if vehicle_ranks else None
    driver_ranks = score_drivers(state["drivers"], best_vehicle["name"] if best_vehicle else "")

    return {
        "ship": ship,
        "recommended_dock": best,
        "all_docks": candidates,
        "recommended_resources": {
            "dock": best,
            "crane": crane_ranks[0] if crane_ranks else None,
            "vehicle": best_vehicle,
            "driver": driver_ranks[0] if driver_ranks else None,
        },
        "rankings": {
            "cranes": crane_ranks,
            "vehicles": vehicle_ranks,
            "drivers": driver_ranks,
        },
    }


def compute_equipment_risks(state: Dict[str, Any]) -> List[Dict[str, Any]]:
    risks = []
    for c in state["cranes"]:
        raw = (100 - c["health"]) * 1.4 + (c["hours_since_service"] / 400.0) * 45 + (15 if c["status"] == "Offline" else 0)
        risk = int(min(99, max(5, round(raw))))
        band = "Critical" if risk >= 70 else ("High" if risk >= 45 else ("Moderate" if risk >= 25 else "Low"))
        risks.append(
            {
                "asset_id": c["id"],
                "asset_type": "Crane",
                "name": c["name"],
                "health": c["health"],
                "hours_since_service": c["hours_since_service"],
                "risk_score": risk,
                "risk_band": band,
                "recommendation": "Schedule immediate inspection" if risk >= 45 else "Nominal — routine check",
            }
        )
    for v in state["vehicles"]:
        raw = (100 - v["health"]) * 1.3 + (v["hours_since_service"] / 450.0) * 40 + (20 if v["fuel_level"] < 30 else 0)
        risk = int(min(99, max(5, round(raw))))
        band = "Critical" if risk >= 70 else ("High" if risk >= 45 else ("Moderate" if risk >= 25 else "Low"))
        rec = []
        if v["fuel_level"] < 35:
            rec.append("Refuel required")
        if v["hours_since_service"] > 300:
            rec.append("Overdue service interval")
        if v["health"] < 75:
            rec.append("Diagnostic check advised")
        risks.append(
            {
                "asset_id": v["id"],
                "asset_type": "Vehicle",
                "name": v["vehicle_type"],
                "health": v["health"],
                "hours_since_service": v["hours_since_service"],
                "risk_score": risk,
                "risk_band": band,
                "recommendation": ", ".join(rec) if rec else "Nominal — ready for dispatch",
            }
        )
    risks.sort(key=lambda x: x["risk_score"], reverse=True)
    return risks


def compute_warehouse_recommendations(state: Dict[str, Any]) -> Dict[str, Any]:
    warehouses = state["warehouses"]
    enriched = []
    warnings = []

    sorted_avail = sorted(warehouses, key=lambda w: (w["occupied"] / max(1, w["capacity"])))
    best_alt = sorted_avail[0] if sorted_avail else None

    for w in warehouses:
        pct = round((w["occupied"] / max(1, w["capacity"])) * 100, 1)
        status = "Critical" if pct >= 90 else ("High" if pct >= 80 else "Normal")
        free = w["capacity"] - w["occupied"]
        alt_msg = None
        if pct >= 85 and best_alt and best_alt["id"] != w["id"]:
            alt_free = best_alt["capacity"] - best_alt["occupied"]
            alt_msg = f"Reroute overflow containers to {best_alt['id']} ({alt_free} slots free, {round(best_alt['occupied']/best_alt['capacity']*100, 1)}% occupied)"
            warnings.append(
                {
                    "warehouse_id": w["id"],
                    "severity": status,
                    "occupancy_pct": pct,
                    "recommendation": alt_msg,
                    "target_warehouse": best_alt["id"],
                }
            )
        enriched.append(
            {
                **w,
                "occupancy_pct": pct,
                "available_space": free,
                "status": status,
                "alternative_recommendation": alt_msg,
            }
        )

    return {"warehouses": enriched, "warnings": warnings, "recommended_overflow_target": best_alt["id"] if best_alt else None}


def compute_dispatch_recommendations(state: Dict[str, Any]) -> Dict[str, Any]:
    ready_containers = [c for c in state["containers"] if c["status"] in ("IN TRANSIT", "DELIVERED", "ALLOCATED")]
    avail_vehicles = score_vehicles(state["vehicles"])
    top_vehicle = avail_vehicles[0] if avail_vehicles else None

    recommendations = []
    for dp in state["dispatches"]:
        mode_reason = (
            "Rail corridor minimizes highway congestion for bulk/cleared batch"
            if dp["mode"] == "Rail"
            else "Road corridor fastest for High-priority cold-chain delivery"
        )
        recommendations.append(
            {
                **dp,
                "recommended_vehicle": dp["vehicle_id"] or (top_vehicle["id"] if top_vehicle else "Pending"),
                "explainability": f"{mode_reason}; Priority: {dp['priority']}; Gate pass: {dp['gate_pass_status']}.",
            }
        )

    return {
        "dispatches": recommendations,
        "ready_container_count": len(ready_containers),
        "best_dispatch_vehicle": top_vehicle,
    }


def compute_predictive_insights(state: Dict[str, Any]) -> Dict[str, Any]:
    kpis = compute_kpis(state)
    risks = compute_equipment_risks(state)
    wh_info = compute_warehouse_recommendations(state)

    high_risk_assets = [r for r in risks if r["risk_score"] >= 45]
    critical_wh = [w for w in wh_info["warehouses"] if w["occupancy_pct"] >= 85]

    delay_prob = min(95, int(18 + kpis["port_stress_score"] * 0.65 + kpis["offline_cranes"] * 14))
    peak_demand_window = "16:00 – 19:30 (3 incoming vessels, +920 TEU surge)"

    forecasts = [
        {
            "id": "PRED-01",
            "category": "Ship Delay Risk",
            "metric": f"{delay_prob}% probability",
            "horizon": "Next 4 Hours",
            "severity": "High" if delay_prob >= 60 else "Moderate",
            "detail": f"Driven by {kpis['dock_occupancy_pct']}% berth load and {kpis['waiting_containers']} queued containers.",
        },
        {
            "id": "PRED-02",
            "category": "Peak Demand Surge",
            "metric": peak_demand_window,
            "horizon": "Next 6 Hours",
            "severity": "High" if kpis["incoming_ships"] >= 3 else "Normal",
            "detail": f"{kpis['incoming_ships']} vessels scheduled; recommend pre-staging D-02 & C-03.",
        },
        {
            "id": "PRED-03",
            "category": "Maintenance Risk",
            "metric": f"{len(high_risk_assets)} asset(s) flagged",
            "horizon": "Next 24 Hours",
            "severity": "Critical" if any(a["risk_score"] >= 70 for a in high_risk_assets) else "Warning",
            "detail": ", ".join(f"{a['asset_id']} ({a['risk_score']}% risk)" for a in high_risk_assets[:3]) or "All assets nominal",
        },
        {
            "id": "PRED-04",
            "category": "Warehouse Overflow ETA",
            "metric": f"{critical_wh[0]['id']} in ~2.4 hrs" if critical_wh else "No overflow expected",
            "horizon": "Next 3 Hours",
            "severity": "Critical" if critical_wh else "Normal",
            "detail": critical_wh[0]["alternative_recommendation"] if critical_wh else "Storage capacity balanced across yards.",
        },
    ]

    # Simple 6-hour statistical projection curve for Recharts
    base_stress = kpis["port_stress_score"]
    trend = [
        {"hour": "Now", "projected_stress": base_stress, "with_ai_recovery": max(15, base_stress - 12)},
        {"hour": "+1h", "projected_stress": min(98, base_stress + 6), "with_ai_recovery": max(15, base_stress - 10)},
        {"hour": "+2h", "projected_stress": min(99, base_stress + 14), "with_ai_recovery": max(18, base_stress - 14)},
        {"hour": "+3h", "projected_stress": min(100, base_stress + 19), "with_ai_recovery": max(18, base_stress - 18)},
        {"hour": "+4h", "projected_stress": min(100, base_stress + 12), "with_ai_recovery": max(15, base_stress - 22)},
        {"hour": "+5h", "projected_stress": min(95, base_stress + 5), "with_ai_recovery": max(12, base_stress - 25)},
    ]

    return {"forecasts": forecasts, "trend": trend}


def analyze_ripple_effect(state: Dict[str, Any], scenario_type: str, target_id: Optional[str] = None) -> Dict[str, Any]:
    base_kpis = compute_kpis(state)
    crane_ranks = score_cranes(state["cranes"], "D-01", "Reefer")
    vehicle_ranks = score_vehicles(state["vehicles"])
    wh_rec = compute_warehouse_recommendations(state)
    alt_wh = wh_rec["recommended_overflow_target"] or "WH-02"

    best_backup_crane = next((c for c in crane_ranks if c["id"] != (target_id or "C-02") and c["score"] > 0), crane_ranks[0])
    best_backup_vehicle = next((v for v in vehicle_ranks if v["status"] == "Available"), vehicle_ranks[0])

    if scenario_type == "crane_failure":
        crane_id = target_id or "C-02"
        crane = next((c for c in state["cranes"] if c["id"] == crane_id), state["cranes"][1])
        ship_id = crane["assigned_ship"] or "SH-101"
        dock_id = crane["assigned_dock"] or "D-01"
        affected_containers = [c for c in state["containers"] if c["assigned_ship"] == ship_id][:3]
        affected_vehicles = [c["assigned_vehicle"] for c in affected_containers if c["assigned_vehicle"]] or ["V-05"]
        affected_dispatches = [d["id"] for d in state["dispatches"] if d["delivery_status"] != "Dispatched"][:2]

        trigger_label = f"Crane {crane_id} Offline / Mechanical Fault"
        nodes = [
            {"id": crane_id, "type": "Crane", "label": f"Crane {crane_id}", "status": "Offline", "impact": "Root Disruption"},
            {"id": ship_id, "type": "Ship", "label": f"Ship {ship_id}", "status": "Delayed", "impact": "+95 min loading delay"},
            {"id": affected_containers[0]["id"] if affected_containers else "CONT-1024", "type": "Container", "label": affected_containers[0]["id"] if affected_containers else "CONT-1024", "status": "Delayed", "impact": "Berth crane queue stalled"},
            {"id": affected_vehicles[0], "type": "Vehicle", "label": f"Vehicle {affected_vehicles[0]}", "status": "Waiting", "impact": "Idle at staging lane (+45m)"},
            {"id": "WH-02", "type": "Warehouse", "label": "Warehouse WH-02", "status": "Pressure", "impact": "Burst arrival spike expected"},
            {"id": affected_dispatches[0] if affected_dispatches else "DSP-04", "type": "Dispatch", "label": f"Dispatch {affected_dispatches[0] if affected_dispatches else 'DSP-04'}", "status": "At Risk", "impact": "Gate slot window missed"},
        ]
        affected_table = [
            {"component": f"Ship {ship_id}", "category": "Vessel", "impact": "Unloading/Loading Delay (+95 mins)", "severity": "Critical"},
            {"component": ", ".join(c["id"] for c in affected_containers) or "CONT-1024", "category": "Containers", "impact": "Processing stalled in Loading Slot", "severity": "High"},
            {"component": f"Vehicle {', '.join(affected_vehicles)}", "category": "Fleet", "impact": "Waiting idle at berth apron", "severity": "High"},
            {"component": f"Dispatch {', '.join(affected_dispatches)}", "category": "Dispatch", "impact": "Road/Rail window slip (+60 mins)", "severity": "Medium"},
            {"component": "Warehouse WH-02", "category": "Storage", "impact": "Delayed batch surge pressure", "severity": "Medium"},
        ]
        recovery_steps = [
            {
                "action": f"Reassign Backup Crane {best_backup_crane['id']} to {dock_id}/{ship_id}",
                "reason": "; ".join(best_backup_crane["reasons"][:3]),
                "score": best_backup_crane["score"],
                "type": "reassign_crane",
                "target": best_backup_crane["id"],
            },
            {
                "action": f"Dispatch {best_backup_vehicle['id']} to clear High-priority Reefer CONT-1024",
                "reason": "; ".join(best_backup_vehicle["reasons"][:2]),
                "score": best_backup_vehicle["score"],
                "type": "reassign_vehicle",
                "target": best_backup_vehicle["id"],
            },
            {
                "action": f"Shift {affected_dispatches[0] if affected_dispatches else 'DSP-04'} slot by +20 mins & prioritize Reefer gate-pass",
                "reason": "Protects cold-chain SLA while absorbing crane transfer time",
                "score": 91.5,
                "type": "adjust_dispatch",
                "target": affected_dispatches[0] if affected_dispatches else "DSP-04",
            },
        ]
        disrupted_kpis = {
            "port_stress_score": min(100, base_kpis["port_stress_score"] + 28),
            "ship_turnaround_hours": round(base_kpis["ship_turnaround_hours"] + 2.4, 1),
            "container_waiting_mins": round(base_kpis["container_waiting_mins"] + 48, 1),
            "delayed_shipments": base_kpis["delayed_shipments"] + len(affected_containers),
        }
        recovered_kpis = {
            "port_stress_score": max(18, base_kpis["port_stress_score"] + 4),
            "ship_turnaround_hours": round(base_kpis["ship_turnaround_hours"] + 0.4, 1),
            "container_waiting_mins": round(base_kpis["container_waiting_mins"] + 8, 1),
            "delayed_shipments": max(0, base_kpis["delayed_shipments"]),
        }

    elif scenario_type == "warehouse_congestion":
        trigger_label = "Warehouse WH-03 Capacity Saturation (100%)"
        nodes = [
            {"id": "WH-03", "type": "Warehouse", "label": "Warehouse WH-03", "status": "Critical", "impact": "600/600 Full — Intake Halted"},
            {"id": "CONT-1026", "type": "Container", "label": "CONT-1026 (Hazmat)", "status": "Blocked", "impact": "No intake bay available"},
            {"id": "V-05", "type": "Vehicle", "label": "Fleet Queue", "status": "Waiting", "impact": "Trucks queuing at Yard C gate"},
            {"id": "D-01", "type": "Dock", "label": "Berth D-01", "status": "Congested", "impact": "Apron buffer overflowing"},
            {"id": "DSP-06", "type": "Dispatch", "label": "Dispatch DSP-06", "status": "Delayed", "impact": "Blocked outbound staging"},
        ]
        affected_table = [
            {"component": "Warehouse WH-03", "category": "Storage", "impact": "100% saturated — intake locked", "severity": "Critical"},
            {"component": "CONT-1026 & Yard C", "category": "Containers", "impact": "Yard spillover blocking haulage lanes", "severity": "High"},
            {"component": "Berth D-01 Apron", "category": "Dock", "impact": "Crane offload rate throttled by 40%", "severity": "High"},
            {"component": "Dispatch DSP-06", "category": "Dispatch", "impact": "Gate clearance delayed +75 mins", "severity": "Medium"},
        ]
        recovery_steps = [
            {
                "action": f"Reroute Yard C & incoming containers to {alt_wh} (50% spare capacity)",
                "reason": "Eliminates Yard C intake deadlock immediately",
                "score": 94.0,
                "type": "reroute_warehouse",
                "target": alt_wh,
            },
            {
                "action": "Expedite Dispatch DSP-05 (Rail) & DSP-06 Gate-Pass Clearance",
                "reason": "Frees 120 warehouse slots within 35 mins",
                "score": 89.2,
                "type": "expedite_dispatch",
                "target": "DSP-06",
            },
        ]
        disrupted_kpis = {
            "port_stress_score": min(100, base_kpis["port_stress_score"] + 24),
            "ship_turnaround_hours": round(base_kpis["ship_turnaround_hours"] + 1.9, 1),
            "container_waiting_mins": round(base_kpis["container_waiting_mins"] + 55, 1),
            "delayed_shipments": base_kpis["delayed_shipments"] + 3,
        }
        recovered_kpis = {
            "port_stress_score": max(15, base_kpis["port_stress_score"] - 5),
            "ship_turnaround_hours": round(base_kpis["ship_turnaround_hours"] + 0.2, 1),
            "container_waiting_mins": round(base_kpis["container_waiting_mins"] + 4, 1),
            "delayed_shipments": max(0, base_kpis["delayed_shipments"] - 1),
        }

    elif scenario_type == "vehicle_shortage":
        trigger_label = "Fleet Vehicle Shortage (V-01 & V-03 Unavailable)"
        nodes = [
            {"id": "FLEET", "type": "Vehicle", "label": "V-01 & V-03 Down", "status": "Offline", "impact": "33% haulage drop"},
            {"id": "CONT-1021", "type": "Container", "label": "CONT-1021 & CONT-1025", "status": "Delayed", "impact": "Stranded on Berth D-01"},
            {"id": "C-01", "type": "Crane", "label": "Crane C-01", "status": "Throttled", "impact": "Waiting for chassis pickup"},
            {"id": "DSP-04", "type": "Dispatch", "label": "Dispatch DSP-04", "status": "At Risk", "impact": "Missing feeder tractors"},
        ]
        affected_table = [
            {"component": "Vehicles V-01, V-03", "category": "Fleet", "impact": "Pulled for emergency service / low fuel", "severity": "Critical"},
            {"component": "Crane C-01", "category": "Crane", "impact": "Idle cycles waiting for apron trucks", "severity": "High"},
            {"component": "CONT-1021, CONT-1025", "category": "Containers", "impact": "Apron dwell time +50 mins", "severity": "High"},
            {"component": "Dispatch DSP-04", "category": "Dispatch", "impact": "Departure pushed back +40 mins", "severity": "Medium"},
        ]
        recovery_steps = [
            {
                "action": f"Reassign AGV {best_backup_vehicle['id']} + Straddle Carrier V-02 to Berth D-01 loop",
                "reason": "; ".join(best_backup_vehicle["reasons"][:2]),
                "score": best_backup_vehicle["score"],
                "type": "reassign_vehicle",
                "target": best_backup_vehicle["id"],
            },
            {
                "action": "Pair Standby Driver DR-05 with V-02 for continuous shuttle",
                "reason": "DR-05 is certified for multi-chassis operations and currently standby",
                "score": 92.0,
                "type": "assign_driver",
                "target": "DR-05",
            },
        ]
        disrupted_kpis = {
            "port_stress_score": min(100, base_kpis["port_stress_score"] + 21),
            "ship_turnaround_hours": round(base_kpis["ship_turnaround_hours"] + 1.6, 1),
            "container_waiting_mins": round(base_kpis["container_waiting_mins"] + 42, 1),
            "delayed_shipments": base_kpis["delayed_shipments"] + 2,
        }
        recovered_kpis = {
            "port_stress_score": max(18, base_kpis["port_stress_score"] + 2),
            "ship_turnaround_hours": round(base_kpis["ship_turnaround_hours"] + 0.3, 1),
            "container_waiting_mins": round(base_kpis["container_waiting_mins"] + 6, 1),
            "delayed_shipments": base_kpis["delayed_shipments"],
        }

    else:  # ship_delay or sudden_arrival
        is_sudden = scenario_type == "sudden_arrival"
        trigger_label = (
            "Sudden High-Priority Vessel Arrival (SH-105, 520 TEU)"
            if is_sudden
            else "Incoming Ship Delay (SH-102 Delayed +120 min)"
        )
        nodes = [
            {"id": "SH-105" if is_sudden else "SH-102", "type": "Ship", "label": "SH-105 (520 TEU)" if is_sudden else "SH-102 (+120m)", "status": "Alert", "impact": "Berth schedule collision"},
            {"id": "D-02", "type": "Dock", "label": "Berth D-02", "status": "Contested", "impact": "Concurrent berth contention"},
            {"id": "C-03", "type": "Crane", "label": "Crane C-03", "status": "Overloaded", "impact": "Peak lift demand spike"},
            {"id": "WH-01", "type": "Warehouse", "label": "Warehouse WH-01", "status": "Pressure", "impact": "85% -> 96% surge risk"},
            {"id": "DSP-05", "type": "Dispatch", "label": "Rail DSP-05", "status": "Reschedule", "impact": "Slot realignment needed"},
        ]
        affected_table = [
            {"component": "Berth D-02 & D-03", "category": "Docks", "impact": "Schedule overlap across incoming ships", "severity": "Critical"},
            {"component": "Crane C-03 & C-04", "category": "Cranes", "impact": "Projected 94% peak utilization", "severity": "High"},
            {"component": "Warehouse WH-01", "category": "Storage", "impact": "Risk of exceeding 95% threshold", "severity": "High"},
            {"component": "Rail Dispatch DSP-05", "category": "Dispatch", "impact": "Needs earlier departure to free yard", "severity": "Medium"},
        ]
        recovery_steps = [
            {
                "action": "Allocate D-02 to High-Priority vessel & D-03 to SH-102",
                "reason": "Minimizes total weighted turnaround across priority tiers",
                "score": 93.4,
                "type": "allocate_dock",
                "target": "D-02",
            },
            {
                "action": f"Divert standard overflow cargo to {alt_wh} & trigger Rail DSP-05 early",
                "reason": "Keeps WH-01 below 88% critical warning line",
                "score": 90.1,
                "type": "reroute_warehouse",
                "target": alt_wh,
            },
        ]
        disrupted_kpis = {
            "port_stress_score": min(100, base_kpis["port_stress_score"] + 25),
            "ship_turnaround_hours": round(base_kpis["ship_turnaround_hours"] + 2.1, 1),
            "container_waiting_mins": round(base_kpis["container_waiting_mins"] + 38, 1),
            "delayed_shipments": base_kpis["delayed_shipments"] + 3,
        }
        recovered_kpis = {
            "port_stress_score": max(20, base_kpis["port_stress_score"] + 3),
            "ship_turnaround_hours": round(base_kpis["ship_turnaround_hours"] + 0.3, 1),
            "container_waiting_mins": round(base_kpis["container_waiting_mins"] + 7, 1),
            "delayed_shipments": base_kpis["delayed_shipments"],
        }

    return {
        "scenario_type": scenario_type,
        "trigger_label": trigger_label,
        "ripple_nodes": nodes,
        "affected_table": affected_table,
        "recovery_steps": recovery_steps,
        "comparison": {
            "baseline": {
                "port_stress_score": base_kpis["port_stress_score"],
                "ship_turnaround_hours": base_kpis["ship_turnaround_hours"],
                "container_waiting_mins": base_kpis["container_waiting_mins"],
                "delayed_shipments": base_kpis["delayed_shipments"],
            },
            "disrupted": disrupted_kpis,
            "recovered": recovered_kpis,
        },
    }


def simulate_what_if(state: Dict[str, Any], params: Dict[str, Any]) -> Dict[str, Any]:
    base = compute_kpis(state)
    cranes_down = int(params.get("cranes_down", 0))
    extra_ships = int(params.get("extra_ships", 0))
    vehicle_shortage_pct = int(params.get("vehicle_shortage_pct", 0))
    warehouse_surge_pct = int(params.get("warehouse_surge_pct", 0))
    ship_delay_mins = int(params.get("ship_delay_mins", 0))

    sim_stress = min(
        100,
        int(
            round(
                base["port_stress_score"]
                + cranes_down * 14
                + extra_ships * 9
                + vehicle_shortage_pct * 0.35
                + warehouse_surge_pct * 0.45
                + (ship_delay_mins / 30.0) * 4
            )
        ),
    )
    sim_turnaround = round(
        base["ship_turnaround_hours"] + cranes_down * 1.4 + extra_ships * 1.1 + (ship_delay_mins / 60.0) * 0.8 + vehicle_shortage_pct * 0.03,
        1,
    )
    sim_wait = round(
        base["container_waiting_mins"] + cranes_down * 22 + extra_ships * 15 + vehicle_shortage_pct * 0.9 + warehouse_surge_pct * 0.7,
        1,
    )
    sim_wh_util = min(100.0, round(base["warehouse_utilization"] + warehouse_surge_pct + extra_ships * 4.5, 1))
    sim_crane_util = min(100.0, round(base["crane_utilization_pct"] + cranes_down * 18 + extra_ships * 11, 1))

    # AI Mitigated projections
    mit_stress = max(18, int(round(sim_stress - (sim_stress - base["port_stress_score"]) * 0.68)))
    mit_turnaround = round(base["ship_turnaround_hours"] + (sim_turnaround - base["ship_turnaround_hours"]) * 0.30, 1)
    mit_wait = round(base["container_waiting_mins"] + (sim_wait - base["container_waiting_mins"]) * 0.28, 1)
    mit_wh_util = max(base["warehouse_utilization"], round(sim_wh_util - 8.5, 1))

    mitigation_actions = []
    if cranes_down > 0:
        mitigation_actions.append("Rebalance remaining active cranes across high-priority berths using weighted health/distance scoring.")
    if extra_ships > 0:
        mitigation_actions.append("Pre-allocate Dock D-02 & D-03 and stagger container offload slots to prevent apron gridlock.")
    if vehicle_shortage_pct > 0:
        mitigation_actions.append("Activate AGV V-04 continuous loop and prioritize Rail Dispatch DSP-05 to cut tractor trips.")
    if warehouse_surge_pct > 0:
        mitigation_actions.append("Divert standard cargo intake to WH-02 & expedite cleared gate passes to release yard bays.")
    if ship_delay_mins > 0:
        mitigation_actions.append("Shift berth window dynamically and pull forward ready containers from Yard A/B.")
    if not mitigation_actions:
        mitigation_actions.append("Port operating within nominal envelope. No emergency mitigation required.")

    return {
        "inputs": {
            "cranes_down": cranes_down,
            "extra_ships": extra_ships,
            "vehicle_shortage_pct": vehicle_shortage_pct,
            "warehouse_surge_pct": warehouse_surge_pct,
            "ship_delay_mins": ship_delay_mins,
        },
        "current": {
            "port_stress_score": base["port_stress_score"],
            "ship_turnaround_hours": base["ship_turnaround_hours"],
            "container_waiting_mins": base["container_waiting_mins"],
            "warehouse_utilization": base["warehouse_utilization"],
            "crane_utilization_pct": base["crane_utilization_pct"],
        },
        "simulated": {
            "port_stress_score": sim_stress,
            "ship_turnaround_hours": sim_turnaround,
            "container_waiting_mins": sim_wait,
            "warehouse_utilization": sim_wh_util,
            "crane_utilization_pct": sim_crane_util,
        },
        "ai_mitigated": {
            "port_stress_score": mit_stress,
            "ship_turnaround_hours": mit_turnaround,
            "container_waiting_mins": mit_wait,
            "warehouse_utilization": mit_wh_util,
            "crane_utilization_pct": max(base["crane_utilization_pct"], sim_crane_util - 9.0),
        },
        "mitigation_actions": mitigation_actions,
    }
