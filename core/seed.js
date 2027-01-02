export default {
  "simulation": true,
  "clock_origin": "2026-12-29T09:00:00+05:30",
  "turnover_min": 15,
  "ships": [
    {
      "id": "S1",
      "name": "Aruna",
      "length_m": 234,
      "draft_m": 11.2,
      "planned_min": 0,
      "ready_min": 120,
      "handling_min": 110,
      "priority": 1,
      "status": "delayed",
      "berth": null,
      "model": "freighter",
      "scene_x": -5,
      "scene_z": 75,
      "cargo": 120,
      "trucks": 4,
      "preferred_berth": "A",
      "stale": false
    },
    {
      "id": "S2",
      "name": "Kaveri",
      "length_m": 160,
      "draft_m": 8.4,
      "planned_min": 0,
      "ready_min": 0,
      "handling_min": 90,
      "priority": 2,
      "status": "waiting",
      "berth": null,
      "model": "feeder",
      "scene_x": -42,
      "scene_z": 34,
      "cargo": 155,
      "trucks": 6,
      "preferred_berth": "A",
      "stale": false
    },
    {
      "id": "S3",
      "name": "Sagara",
      "length_m": 240,
      "draft_m": 11.1,
      "planned_min": -120,
      "ready_min": -120,
      "handling_min": 80,
      "priority": 1,
      "status": "damage_hold",
      "berth": "C",
      "model": "freighter",
      "scene_x": 40,
      "scene_z": 6,
      "cargo": 190,
      "trucks": 4,
      "preferred_berth": "A",
      "stale": false
    },
    {
      "id": "S4",
      "name": "Nila",
      "length_m": 182,
      "draft_m": 9.1,
      "planned_min": 260,
      "ready_min": 260,
      "handling_min": 70,
      "priority": 2,
      "status": "inbound",
      "berth": null,
      "model": "feeder",
      "scene_x": 43,
      "scene_z": 58,
      "cargo": 225,
      "trucks": 4,
      "preferred_berth": "A",
      "stale": false
    },
    {
      "id": "S5",
      "name": "Varuna",
      "length_m": 277,
      "draft_m": 12.8,
      "planned_min": 300,
      "ready_min": 300,
      "handling_min": 125,
      "priority": 2,
      "status": "inbound",
      "berth": null,
      "model": "freighter",
      "scene_x": -65,
      "scene_z": 97,
      "cargo": 260,
      "trucks": 4,
      "preferred_berth": "B",
      "stale": false
    },
    {
      "id": "S6",
      "name": "Tarang",
      "length_m": 186,
      "draft_m": 9.4,
      "planned_min": 395,
      "ready_min": 395,
      "handling_min": 100,
      "priority": 2,
      "status": "inbound",
      "berth": null,
      "model": "feeder",
      "scene_x": 23,
      "scene_z": 117,
      "cargo": 295,
      "trucks": 4,
      "preferred_berth": "A",
      "stale": false
    }
  ],
  "cranes": [
    {
      "id": "QA",
      "berth": "A",
      "status": "ready"
    },
    {
      "id": "QB",
      "berth": "B",
      "status": "damaged"
    },
    {
      "id": "QC",
      "berth": "C",
      "status": "ready"
    }
  ],
  "berths": [
    {
      "id": "A",
      "max_length_m": 260,
      "max_draft_m": 12.0,
      "status": "open",
      "scene_x": -40
    },
    {
      "id": "B",
      "max_length_m": 290,
      "max_draft_m": 14.0,
      "status": "open",
      "scene_x": 0
    },
    {
      "id": "C",
      "max_length_m": 300,
      "max_draft_m": 14.0,
      "status": "occupied",
      "scene_x": 40
    }
  ],
  "incidents": [
    {
      "id": "I1",
      "ship": "S1",
      "crane": null,
      "kind": "delay",
      "severity": "amber",
      "reason": "Revised arrival 11:00 IST from simulated voyage update",
      "acknowledged": 0
    },
    {
      "id": "I2",
      "ship": "S3",
      "crane": null,
      "kind": "vessel_damage",
      "severity": "red",
      "reason": "Hull damage reported. Inspection hold at C",
      "acknowledged": 0
    },
    {
      "id": "I3",
      "ship": null,
      "crane": "QB",
      "kind": "crane_damage",
      "severity": "red",
      "reason": "Hoist fault reported. Crane unavailable at B",
      "acknowledged": 0
    }
  ],
  "decisions": [],
  "clock": 0,
  "version": 1,
  "bookings": [],
  "gate": {
    "capacity": 4,
    "internal_wait": 1
  },
  "rates": {
    "vessel": 12000,
    "crane": 3000,
    "truck": 600
  },
  "protected": {
    "S1": 120
  },
  "reserve_min": 0,
  "revenue": null,
  "expenses": null,
  "weather": "Clear",
  "run": 1
};
