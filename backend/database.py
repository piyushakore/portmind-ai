import sqlite3
from pathlib import Path
from typing import Any, Dict, List

DB_PATH = Path(__file__).resolve().parent / "portmind.db"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False, timeout=10.0)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(force_reset: bool = False) -> None:
    conn = get_connection()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS docks (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            status TEXT NOT NULL, -- Available, Occupied, Under Maintenance
            max_capacity INTEGER NOT NULL,
            crane_ids TEXT NOT NULL,
            current_ship_id TEXT,
            x REAL NOT NULL,
            y REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS ships (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            eta TEXT NOT NULL,
            cargo_quantity INTEGER NOT NULL,
            cargo_type TEXT NOT NULL,
            priority TEXT NOT NULL, -- High, Medium, Low
            status TEXT NOT NULL, -- Incoming, Docked, Delayed, Departed
            assigned_dock TEXT,
            turnaround_hours REAL NOT NULL,
            delay_minutes INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS cranes (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            crane_type TEXT NOT NULL,
            health INTEGER NOT NULL,
            status TEXT NOT NULL, -- Active, Idle, Offline, Maintenance
            assigned_dock TEXT,
            assigned_ship TEXT,
            workload INTEGER NOT NULL, -- 0-100
            distance_score REAL NOT NULL, -- meters from central quay
            hours_since_service INTEGER NOT NULL,
            cargo_compatibility TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS vehicles (
            id TEXT PRIMARY KEY,
            vehicle_type TEXT NOT NULL,
            fuel_level INTEGER NOT NULL,
            health INTEGER NOT NULL,
            location TEXT NOT NULL,
            availability TEXT NOT NULL, -- Available, Assigned, Maintenance
            assigned_container TEXT,
            assigned_driver TEXT,
            distance_meters INTEGER NOT NULL,
            workload INTEGER NOT NULL,
            hours_since_service INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS drivers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            duty_status TEXT NOT NULL, -- On Duty, Off Duty, Break
            assigned_vehicle TEXT,
            current_trip TEXT,
            availability TEXT NOT NULL, -- Available, Assigned, Unavailable
            compatibility TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS warehouses (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            yard_zone TEXT NOT NULL,
            capacity INTEGER NOT NULL,
            occupied INTEGER NOT NULL,
            sensitive_support INTEGER NOT NULL DEFAULT 1,
            avg_temp REAL NOT NULL DEFAULT 4.0
        );

        CREATE TABLE IF NOT EXISTS containers (
            id TEXT PRIMARY KEY,
            bol_number TEXT NOT NULL,
            booking_number TEXT NOT NULL,
            container_type TEXT NOT NULL, -- Standard, Reefer, Hazmat, Oversized
            priority TEXT NOT NULL, -- High, Medium, Low
            location TEXT NOT NULL,
            assigned_ship TEXT,
            assigned_vehicle TEXT,
            destination_warehouse TEXT,
            status TEXT NOT NULL, -- WAITING QUEUE, ALLOCATED, LOADING SLOT, IN TRANSIT, DELIVERED
            eta_delivery TEXT NOT NULL,
            temperature_c REAL,
            condition_status TEXT NOT NULL,
            delayed INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS dispatches (
            id TEXT PRIMARY KEY,
            mode TEXT NOT NULL, -- Rail, Road
            route_name TEXT NOT NULL,
            vehicle_id TEXT,
            container_ids TEXT NOT NULL,
            warehouse_id TEXT NOT NULL,
            gate_pass_status TEXT NOT NULL, -- Issued, Pending Inspection, Cleared, Delayed
            scheduled_time TEXT NOT NULL,
            delivery_status TEXT NOT NULL, -- Scheduled, Ready, Dispatched, Delayed
            priority TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS maintenance_logs (
            id TEXT PRIMARY KEY,
            asset_id TEXT NOT NULL,
            asset_type TEXT NOT NULL,
            issue TEXT NOT NULL,
            scheduled_date TEXT NOT NULL,
            status TEXT NOT NULL, -- Upcoming, In Progress, Completed, Overdue
            last_service_date TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS alerts (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            severity TEXT NOT NULL, -- Critical, Warning, Info
            module TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            resolved INTEGER NOT NULL DEFAULT 0
        );
        """
    )

    if force_reset:
        for tbl in (
            "docks",
            "ships",
            "cranes",
            "vehicles",
            "drivers",
            "warehouses",
            "containers",
            "dispatches",
            "maintenance_logs",
            "alerts",
        ):
            cur.execute(f"DELETE FROM {tbl}")

    # Check if already seeded
    cur.execute("SELECT COUNT(*) FROM docks")
    if cur.fetchone()[0] == 0:
        seed_data(conn)

    conn.commit()
    conn.close()


def seed_data(conn: sqlite3.Connection) -> None:
    cur = conn.cursor()

    docks = [
        ("D-01", "North Deepwater Berth", "Occupied", 650, "C-01,C-02", "SH-101", 120, 90),
        ("D-02", "Central Container Quay", "Available", 550, "C-03", None, 310, 90),
        ("D-03", "East Reefer Terminal", "Available", 400, "C-04", None, 500, 90),
        ("D-04", "South Bulk & Auxiliary", "Under Maintenance", 350, "", None, 690, 90),
    ]
    cur.executemany("INSERT INTO docks VALUES (?, ?, ?, ?, ?, ?, ?, ?)", docks)

    ships = [
        ("SH-101", "MV Pacific Horizon", "Docked (08:30)", 500, "Mixed & Reefer", "High", "Docked", "D-01", 14.5, 0),
        ("SH-102", "MV Atlas Meridian", "Today 15:10", 300, "Standard Containers", "Medium", "Incoming", None, 10.0, 0),
        ("SH-103", "MV Nordic Star", "Today 16:45", 200, "Industrial & Bulk", "Low", "Incoming", None, 8.5, 15),
        ("SH-104", "MV Orion Voyager", "Today 18:20", 420, "Pharma Reefer", "High", "Incoming", None, 12.0, 0),
    ]
    cur.executemany("INSERT INTO ships VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", ships)

    cranes = [
        ("C-01", "STS Gantry Alpha", "Ship-to-Shore", 92, "Active", "D-01", "SH-101", 72, 40, 110, "Standard,Reefer,Hazmat"),
        ("C-02", "STS Gantry Bravo", "Ship-to-Shore", 86, "Active", "D-01", "SH-101", 68, 55, 290, "Standard,Reefer"),
        ("C-03", "STS Gantry Charlie", "Ship-to-Shore", 95, "Idle", "D-02", None, 15, 75, 80, "Standard,Reefer,Hazmat"),
        ("C-04", "RTG Reefer Crane", "Yard & Quay Gantry", 78, "Idle", "D-03", None, 25, 130, 340, "Standard,Reefer,Industrial"),
    ]
    cur.executemany("INSERT INTO cranes VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", cranes)

    vehicles = [
        ("V-01", "Heavy Terminal Tractor", 84, 91, "Berth D-01", "Assigned", "CONT-1021", "DR-01", 60, 65, 140),
        ("V-02", "Straddle Carrier", 76, 88, "Yard A", "Available", None, "DR-02", 140, 20, 180),
        ("V-03", "Reefer Haulage Truck", 28, 72, "Warehouse WH-01", "Available", None, None, 220, 30, 310),
        ("V-04", "AGV Autonomous Carrier", 91, 96, "Staging Zone", "Available", None, "DR-03", 95, 10, 60),
        ("V-05", "Heavy Terminal Tractor", 88, 94, "Yard B", "Assigned", "CONT-1024", "DR-04", 80, 55, 95),
        ("V-06", "Flatbed Rail Shuttle", 64, 61, "Repair Bay", "Maintenance", None, None, 400, 0, 460),
    ]
    cur.executemany("INSERT INTO vehicles VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", vehicles)

    drivers = [
        ("DR-01", "Rohan Kulkarni", "On Duty", "V-01", "Berth D-01 -> WH-01", "Assigned", "Heavy Terminal Tractor,Straddle Carrier"),
        ("DR-02", "Maya Nair", "On Duty", "V-02", "Standby Yard A", "Available", "Straddle Carrier,Reefer Haulage Truck"),
        ("DR-03", "Vikram Singh", "On Duty", "V-04", "Standby Staging", "Available", "AGV Autonomous Carrier,Heavy Terminal Tractor"),
        ("DR-04", "Elena Rostova", "On Duty", "V-05", "Yard B -> WH-02", "Assigned", "Heavy Terminal Tractor,Reefer Haulage Truck"),
        ("DR-05", "Arjun Mehta", "On Duty", None, "Standby Gate", "Available", "Heavy Terminal Tractor,Reefer Haulage Truck,Flatbed Rail Shuttle"),
        ("DR-06", "Liam O'Connor", "Off Duty", None, "Rest Period", "Unavailable", "Heavy Terminal Tractor"),
    ]
    cur.executemany("INSERT INTO drivers VALUES (?, ?, ?, ?, ?, ?, ?)", drivers)

    warehouses = [
        ("WH-01", "Warehouse 01 (General Cargo)", "Yard A", 1000, 850, 1, 18.2),
        ("WH-02", "Warehouse 02 (Cold & Reefer)", "Yard B", 800, 400, 1, -18.5),
        ("WH-03", "Warehouse 03 (High-Density Hazmat/Bulk)", "Yard C", 600, 570, 1, 12.0),
    ]
    cur.executemany("INSERT INTO warehouses VALUES (?, ?, ?, ?, ?, ?, ?)", warehouses)

    containers = [
        ("CONT-1024", "BOL-99421", "BK-7710", "Reefer", "High", "Yard B", "SH-101", "V-05", "WH-02", "IN TRANSIT", "15:40", -18.4, "Nominal (-18.4°C)", 0),
        ("CONT-1021", "BOL-99418", "BK-7704", "Standard", "High", "Berth D-01", "SH-101", "V-01", "WH-01", "LOADING SLOT", "16:05", 21.0, "Normal", 0),
        ("CONT-1025", "BOL-99425", "BK-7712", "Reefer", "High", "Berth D-01", "SH-101", None, "WH-02", "ALLOCATED", "16:30", -17.9, "Temp Watch (-17.9°C)", 0),
        ("CONT-1026", "BOL-99430", "BK-7718", "Hazmat", "Medium", "Yard C", "SH-101", None, "WH-03", "WAITING QUEUE", "17:15", 14.2, "Sealed / Pressure OK", 1),
        ("CONT-1027", "BOL-99432", "BK-7721", "Standard", "Medium", "WH-02", "SH-101", None, "WH-02", "DELIVERED", "Completed", 19.5, "Normal", 0),
        ("CONT-1028", "BOL-99439", "BK-7729", "Reefer", "High", "Ship Hold SH-104", "SH-104", None, "WH-02", "WAITING QUEUE", "19:00", -19.1, "Nominal (-19.1°C)", 0),
        ("CONT-1029", "BOL-99441", "BK-7733", "Standard", "Low", "Ship Hold SH-102", "SH-102", None, "WH-01", "WAITING QUEUE", "17:45", 22.0, "Normal", 0),
    ]
    cur.executemany("INSERT INTO containers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", containers)

    dispatches = [
        ("DSP-04", "Road", "Highway Corridor NH-48", "V-05", "CONT-1024,CONT-1025", "WH-02", "Issued", "16:15", "Scheduled", "High"),
        ("DSP-05", "Rail", "Inland Freight Express R-12", "V-02", "CONT-1027", "WH-02", "Cleared", "15:50", "Ready", "Medium"),
        ("DSP-06", "Road", "Industrial West Gate", None, "CONT-1026", "WH-03", "Pending Inspection", "17:30", "Delayed", "Medium"),
    ]
    cur.executemany("INSERT INTO dispatches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", dispatches)

    maintenance_logs = [
        ("M-01", "D-04", "Dock", "Hydraulic fender & shore power upgrade", "Today 18:00", "In Progress", "2026-10-12"),
        ("M-02", "V-06", "Vehicle", "Axle bearing replacement", "Today 17:00", "In Progress", "2026-09-28"),
        ("M-03", "C-04", "Crane", "Hoist cable tension & motor check (340h)", "Tomorrow 09:00", "Upcoming", "2026-11-01"),
        ("M-04", "V-03", "Vehicle", "Fuel injector service & refuel required", "Today 16:00", "Overdue", "2026-10-04"),
    ]
    cur.executemany("INSERT INTO maintenance_logs VALUES (?, ?, ?, ?, ?, ?, ?)", maintenance_logs)

    alerts = [
        ("ALT-01", "Warehouse WH-03 Critical Capacity", "WH-03 is at 95% (570/600). Recommend rerouting new cargo to WH-02.", "Critical", "Warehouse", "14:18", 0),
        ("ALT-02", "Vehicle V-03 Low Fuel", "V-03 fuel level dropped to 28%. Schedule refuel before heavy haulage.", "Warning", "Fleet", "14:12", 0),
        ("ALT-03", "Crane C-04 Maintenance Due", "C-04 has reached 340 operating hours since last service.", "Warning", "Equipment", "14:05", 0),
        ("ALT-04", "Ship SH-102 Approaching", "MV Atlas Meridian (300 containers) arriving at 15:10. Dock D-02 recommended.", "Info", "Ship & Dock", "14:22", 0),
    ]
    cur.executemany("INSERT INTO alerts VALUES (?, ?, ?, ?, ?, ?, ?)", alerts)


def fetch_all_state() -> Dict[str, Any]:
    conn = get_connection()
    cur = conn.cursor()

    def rows(table: str) -> List[Dict[str, Any]]:
        cur.execute(f"SELECT * FROM {table}")
        return [dict(r) for r in cur.fetchall()]

    state = {
        "docks": rows("docks"),
        "ships": rows("ships"),
        "cranes": rows("cranes"),
        "vehicles": rows("vehicles"),
        "drivers": rows("drivers"),
        "warehouses": rows("warehouses"),
        "containers": rows("containers"),
        "dispatches": rows("dispatches"),
        "maintenance_logs": rows("maintenance_logs"),
        "alerts": rows("alerts"),
    }
    conn.close()
    return state
