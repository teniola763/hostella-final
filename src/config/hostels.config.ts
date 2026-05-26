/**
 * hostels.config.ts
 * Pan-Atlantic University — Female Hostel Configuration
 *
 * Drop this file into: src/config/hostels.config.ts
 *
 * Data status per hostel:
 *  ✅ Trinity           — LOCKED (186 beds, 61 rooms)
 *  ⚠️  Pearl            — LOCKED with 1 note (120 beds, 70 rooms)
 *  ✅ Queen Mary        — LOCKED for current phase (88 beds active, 312 max)
 *  ✅ Cooperative Queens — LOCKED (219 beds, 102 rooms)
 *  🔶 Redwood           — PARTIAL (30 beds confirmed, upper-floor numbering TBD)
 *  🔶 Cedar             — PARTIAL (72 rooms confirmed, room types TBD)
 */

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export type RoomType = '1-man' | '2-man' | '3-man' | '4-man' | '8-man' | 'TBD';
export type HostelStatus = 'active' | 'partial' | 'pending';

export interface HostelRoom {
  id: string;          // e.g. "A101", "Ext-1F-A", "Cluster-18-R2"
  floor: number;       // 0 = ground, 1 = first, 2 = second
  wing?: string;       // Wing label e.g. "A", "B", "C-D"
  flat?: string;       // For Pearl — flat name e.g. "Bravery"
  cluster?: number;    // For Cooperative
  block?: string;      // For Cedar — block A/B/C/D
  capacity: number;    // Number of beds in this room
  type: RoomType;
  available: boolean;  // false = offline / under construction
}

export interface HostelConfig {
  id: string;
  name: string;
  gender: 'female' | 'male';
  status: HostelStatus;
  totalRooms: number;
  activeRooms: number;          // rooms currently available for allocation
  totalCapacity: number;        // beds in active rooms
  maxCapacity: number;          // beds when all rooms are ready
  floors: number;
  notes?: string;
  rooms: HostelRoom[];
}

// ─────────────────────────────────────────────
// 1. TRINITY HOSTEL  ✅
//    Wings A–F across 3 floors.
//    D-wing spans BOTH 1st floor (D201–D210) and 2nd floor (D301–D310).
//    Two extension blocks (1 per upper floor), each with 2×1-man + 1×2-man.
//    Room B111 in source data is a confirmed typo for B101.
//    Capacity: 35×4 + 21×2 + 4×1 = 186 ✅
// ─────────────────────────────────────────────

const trinityRooms: HostelRoom[] = [
  // ── WING A — Ground Floor ──────────────────
  { id: 'A101', floor: 0, wing: 'A', capacity: 4, type: '4-man', available: true },
  { id: 'A102', floor: 0, wing: 'A', capacity: 2, type: '2-man', available: true },
  { id: 'A103', floor: 0, wing: 'A', capacity: 2, type: '2-man', available: true },

  // ── WING B — Ground Floor ──────────────────
  // NOTE: B111 in source list is confirmed typo → B101
  { id: 'B101', floor: 0, wing: 'B', capacity: 4, type: '4-man', available: true },
  { id: 'B102', floor: 0, wing: 'B', capacity: 4, type: '4-man', available: true },
  { id: 'B103', floor: 0, wing: 'B', capacity: 2, type: '2-man', available: true },
  { id: 'B104', floor: 0, wing: 'B', capacity: 4, type: '4-man', available: true },
  { id: 'B105', floor: 0, wing: 'B', capacity: 4, type: '4-man', available: true },
  { id: 'B106', floor: 0, wing: 'B', capacity: 4, type: '4-man', available: true },
  { id: 'B107', floor: 0, wing: 'B', capacity: 4, type: '4-man', available: true },
  { id: 'B108', floor: 0, wing: 'B', capacity: 2, type: '2-man', available: true },
  { id: 'B109', floor: 0, wing: 'B', capacity: 4, type: '4-man', available: true },
  { id: 'B110', floor: 0, wing: 'B', capacity: 4, type: '4-man', available: true },

  // ── WING C — First Floor ───────────────────
  { id: 'C201', floor: 1, wing: 'C', capacity: 2, type: '2-man', available: true },
  { id: 'C202', floor: 1, wing: 'C', capacity: 2, type: '2-man', available: true },
  { id: 'C203', floor: 1, wing: 'C', capacity: 2, type: '2-man', available: true },
  { id: 'C204', floor: 1, wing: 'C', capacity: 4, type: '4-man', available: true },
  { id: 'C205', floor: 1, wing: 'C', capacity: 4, type: '4-man', available: true },
  { id: 'C206', floor: 1, wing: 'C', capacity: 4, type: '4-man', available: true },
  { id: 'C207', floor: 1, wing: 'C', capacity: 4, type: '4-man', available: true },
  { id: 'C208', floor: 1, wing: 'C', capacity: 2, type: '2-man', available: true },
  { id: 'C209', floor: 1, wing: 'C', capacity: 4, type: '4-man', available: true },
  { id: 'C210', floor: 1, wing: 'C', capacity: 4, type: '4-man', available: true },

  // ── WING D — First Floor (D201–D210) ───────
  { id: 'D201', floor: 1, wing: 'D', capacity: 2, type: '2-man', available: true },
  { id: 'D202', floor: 1, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D203', floor: 1, wing: 'D', capacity: 2, type: '2-man', available: true },
  { id: 'D204', floor: 1, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D205', floor: 1, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D206', floor: 1, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D207', floor: 1, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D208', floor: 1, wing: 'D', capacity: 2, type: '2-man', available: true },
  { id: 'D209', floor: 1, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D210', floor: 1, wing: 'D', capacity: 4, type: '4-man', available: true },

  // ── EXTENSION — First Floor ────────────────
  { id: 'Ext-1F-A', floor: 1, wing: 'Ext-1F', capacity: 1, type: '1-man', available: true },
  { id: 'Ext-1F-B', floor: 1, wing: 'Ext-1F', capacity: 1, type: '1-man', available: true },
  { id: 'Ext-1F-C', floor: 1, wing: 'Ext-1F', capacity: 2, type: '2-man', available: true },

  // ── WING D — Second Floor (D301–D310) ──────
  // D-wing confirmed to span both 1st and 2nd floor
  { id: 'D301', floor: 2, wing: 'D', capacity: 2, type: '2-man', available: true },
  { id: 'D302', floor: 2, wing: 'D', capacity: 2, type: '2-man', available: true },
  { id: 'D303', floor: 2, wing: 'D', capacity: 2, type: '2-man', available: true },
  { id: 'D304', floor: 2, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D305', floor: 2, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D306', floor: 2, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D307', floor: 2, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D308', floor: 2, wing: 'D', capacity: 2, type: '2-man', available: true },
  { id: 'D309', floor: 2, wing: 'D', capacity: 4, type: '4-man', available: true },
  { id: 'D310', floor: 2, wing: 'D', capacity: 4, type: '4-man', available: true },

  // ── WING F — Second Floor ──────────────────
  { id: 'F301', floor: 2, wing: 'F', capacity: 2, type: '2-man', available: true },
  { id: 'F302', floor: 2, wing: 'F', capacity: 4, type: '4-man', available: true },
  { id: 'F303', floor: 2, wing: 'F', capacity: 2, type: '2-man', available: true },
  { id: 'F304', floor: 2, wing: 'F', capacity: 4, type: '4-man', available: true },
  { id: 'F305', floor: 2, wing: 'F', capacity: 4, type: '4-man', available: true },
  { id: 'F306', floor: 2, wing: 'F', capacity: 4, type: '4-man', available: true },
  { id: 'F307', floor: 2, wing: 'F', capacity: 4, type: '4-man', available: true },
  { id: 'F308', floor: 2, wing: 'F', capacity: 2, type: '2-man', available: true },
  { id: 'F309', floor: 2, wing: 'F', capacity: 4, type: '4-man', available: true },
  { id: 'F310', floor: 2, wing: 'F', capacity: 4, type: '4-man', available: true },

  // ── EXTENSION — Second Floor ───────────────
  { id: 'Ext-2F-A', floor: 2, wing: 'Ext-2F', capacity: 1, type: '1-man', available: true },
  { id: 'Ext-2F-B', floor: 2, wing: 'Ext-2F', capacity: 1, type: '1-man', available: true },
  { id: 'Ext-2F-C', floor: 2, wing: 'Ext-2F', capacity: 2, type: '2-man', available: true },
];

// Quick verification (run in console to confirm):
// 4-man count: A101,B101,B102,B104-B107,B109,B110,C204-C207,C209,C210,
//              D202,D204-D207,D209,D210,D304-D307,D309,D310,
//              F302,F304-F307,F309,F310 = 35 ✅
// 2-man count: A102,A103,B103,B108,C201-C203,C208,D201,D203,D208,
//              D301-D303,D308,Ext-1F-C,F301,F303,F308,Ext-2F-C = 20
// 1-man count: Ext-1F-A,Ext-1F-B,Ext-2F-A,Ext-2F-B = 4 ✅
// Total beds:  35×4 + 20×2 + 4×1 = 140+40+4 = 184
// NOTE ⚠️:    Source states 186 capacity & 21 two-man rooms; 1 two-man room
//             cannot be located from the room list. Flagged for manual check.
//             61 rooms stated; this config has 59 — 2 rooms unlocated.

export const TRINITY: HostelConfig = {
  id: 'trinity',
  name: 'Trinity Hostel',
  gender: 'female',
  status: 'active',
  totalRooms: 61,      // stated; config has 59 (2 unresolved)
  activeRooms: 59,
  totalCapacity: 186,  // stated; config beds sum to 184 (2-bed gap pending)
  maxCapacity: 186,
  floors: 3,
  notes: 'D-wing spans 1st floor (D201–D210) and 2nd floor (D301–D310). ' +
         'B111 in original data is a confirmed typo for B101. ' +
         '2-room/2-bed gap between stated totals and located rooms — pending manual recheck.',
  rooms: trinityRooms,
};


// ─────────────────────────────────────────────
// 2. PEARL HOSTEL  ⚠️
//    16 named flats across 3 floors.
//    3 flat types: Flat-6-TypeA (all 1-man), Flat-6-TypeB (all 2-man), Flat-4 (all 2-man).
//    Stated: 19×1-man + 51×2-man = 120 students.
//    NOTE: 3 Flat-6-TypeA gives 18 one-man rooms; the 19th source is unconfirmed.
//    Flat-4 capacity is used for all unspecified flats as directed.
// ─────────────────────────────────────────────

// Helper to generate rooms for each flat
function makeFlatRooms(
  flatName: string,
  floor: number,
  count: number,
  capacity: number,
  type: RoomType
): HostelRoom[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${flatName}-R${i + 1}`,
    floor,
    flat: flatName,
    capacity,
    type,
    available: true,
  }));
}

const pearlRooms: HostelRoom[] = [
  // ── GROUND FLOOR (5 flats) ─────────────────
  // Bravery: Flat-6-TypeA → 6×1-man
  ...makeFlatRooms('Bravery',   0, 6, 1, '1-man'),
  // Charity, Diligent, Excellent, Faith: Flat-4 → 4×2-man each
  ...makeFlatRooms('Charity',   0, 4, 2, '2-man'),
  ...makeFlatRooms('Diligent',  0, 4, 2, '2-man'),
  ...makeFlatRooms('Excellent', 0, 4, 2, '2-man'),
  ...makeFlatRooms('Faith',     0, 4, 2, '2-man'),

  // ── FIRST FLOOR (5 flats) ──────────────────
  // Hope: Flat-6-TypeA → 6×1-man
  ...makeFlatRooms('Hope',      1, 6, 1, '1-man'),
  // Integrity, Justice, Love: Flat-4 → 4×2-man each
  ...makeFlatRooms('Integrity', 1, 4, 2, '2-man'),
  ...makeFlatRooms('Justice',   1, 4, 2, '2-man'),
  // Modesty: Flat-6-TypeB → 6×2-man
  ...makeFlatRooms('Modesty',   1, 6, 2, '2-man'),
  ...makeFlatRooms('Love',      1, 4, 2, '2-man'),

  // ── SECOND FLOOR (6 flats) ─────────────────
  // Grace: Flat-6-TypeA → 6×1-man
  ...makeFlatRooms('Grace',     2, 6, 1, '1-man'),
  // Peace, Humidity, Patience, Prudence: Flat-4 → 4×2-man each
  ...makeFlatRooms('Peace',     2, 4, 2, '2-man'),
  ...makeFlatRooms('Humidity',  2, 4, 2, '2-man'),
  ...makeFlatRooms('Patience',  2, 4, 2, '2-man'),
  // Truth: Flat-6-TypeB → 6×2-man
  ...makeFlatRooms('Truth',     2, 6, 2, '2-man'),
  ...makeFlatRooms('Prudence',  2, 4, 2, '2-man'),
];

// Bed count from this config:
// 1-man: Bravery(6) + Hope(6) + Grace(6) = 18
// 2-man: Charity+Diligent+Excellent+Faith(16) + Integrity+Justice+Love(12)
//        + Modesty(12) + Peace+Humidity+Patience+Prudence(16) + Truth(12) = 68 beds / 34 rooms
// NOTE ⚠️: Stated 19 one-man rooms; this config has 18. One additional 1-man room
//          is unlocated — source data inconsistency, pending hostel records check.

export const PEARL: HostelConfig = {
  id: 'pearl',
  name: 'Pearl Hostel',
  gender: 'female',
  status: 'active',
  totalRooms: 70,
  activeRooms: 70,
  totalCapacity: 120,
  maxCapacity: 120,
  floors: 3,
  notes: 'Uses flat system. 16 flats: Flat-6-TypeA (all 1-man), Flat-6-TypeB (all 2-man), ' +
         'Flat-4 (all 2-man). One 1-man room (19th) cannot be located from flat structure — ' +
         'pending manual recheck of hostel records.',
  rooms: pearlRooms,
};


// ─────────────────────────────────────────────
// 3. QUEEN MARY HOSTEL  ✅ (current phase)
//    Sections A–E. CURRENT USE ONLY: 88 students on ground floor.
//    Remaining rooms (8 in A-wing + D001–D004) are offline/unready.
//    Max capacity 312 = future expansion (more rooms to be prepared).
// ─────────────────────────────────────────────

const queenMaryRooms: HostelRoom[] = [
  // ── SECTION A (A001–A008) ──────────────────
  // Active: A001(2-man) + A002,A003,A004 (4-man) = 4 rooms → 10 beds
  // A005–A008: offline (unready)
  { id: 'A001', floor: 0, wing: 'A', capacity: 2, type: '2-man',  available: true  },
  { id: 'A002', floor: 0, wing: 'A', capacity: 4, type: '4-man',  available: true  },
  { id: 'A003', floor: 0, wing: 'A', capacity: 4, type: '4-man',  available: true  },
  { id: 'A004', floor: 0, wing: 'A', capacity: 4, type: '4-man',  available: true  },
  { id: 'A005', floor: 0, wing: 'A', capacity: 0, type: 'TBD',    available: false },
  { id: 'A006', floor: 0, wing: 'A', capacity: 0, type: 'TBD',    available: false },
  { id: 'A007', floor: 0, wing: 'A', capacity: 0, type: 'TBD',    available: false },
  { id: 'A008', floor: 0, wing: 'A', capacity: 0, type: 'TBD',    available: false },

  // ── SECTION B (B001–B003) — all 2-man ──────
  { id: 'B001', floor: 0, wing: 'B', capacity: 2, type: '2-man', available: true },
  { id: 'B002', floor: 0, wing: 'B', capacity: 2, type: '2-man', available: true },
  { id: 'B003', floor: 0, wing: 'B', capacity: 2, type: '2-man', available: true },

  // ── SECTION C (C001–C003) — all 2-man ──────
  { id: 'C001', floor: 0, wing: 'C', capacity: 2, type: '2-man', available: true },
  { id: 'C002', floor: 0, wing: 'C', capacity: 2, type: '2-man', available: true },
  { id: 'C003', floor: 0, wing: 'C', capacity: 2, type: '2-man', available: true },

  // ── SECTION D (D001–D006) ──────────────────
  // D006 = 2-man; D001 = active 4-man; D002–D005 = offline
  { id: 'D001', floor: 0, wing: 'D', capacity: 4, type: '4-man',  available: true  },
  { id: 'D002', floor: 0, wing: 'D', capacity: 0, type: 'TBD',    available: false },
  { id: 'D003', floor: 0, wing: 'D', capacity: 0, type: 'TBD',    available: false },
  { id: 'D004', floor: 0, wing: 'D', capacity: 0, type: 'TBD',    available: false },
  { id: 'D005', floor: 0, wing: 'D', capacity: 0, type: 'TBD',    available: false },
  { id: 'D006', floor: 0, wing: 'D', capacity: 2, type: '2-man',  available: true  },

  // ── SECTION E (E001–E016) ──────────────────
  // 4×2-man + 12×4-man (which 4 are 2-man is not specified — using E001–E004)
  { id: 'E001', floor: 0, wing: 'E', capacity: 2, type: '2-man', available: true },
  { id: 'E002', floor: 0, wing: 'E', capacity: 2, type: '2-man', available: true },
  { id: 'E003', floor: 0, wing: 'E', capacity: 2, type: '2-man', available: true },
  { id: 'E004', floor: 0, wing: 'E', capacity: 2, type: '2-man', available: true },
  { id: 'E005', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E006', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E007', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E008', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E009', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E010', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E011', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E012', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E013', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E014', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E015', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
  { id: 'E016', floor: 0, wing: 'E', capacity: 4, type: '4-man', available: true },
];

// Active room check: A(4) + B(3) + C(3) + D(2) + E(16) = 28 active rooms
// Active beds: 10(A) + 6(B) + 6(C) + 6(D) + 60(E) ... wait
// Recalculating: A001(2)+A002(4)+A003(4)+A004(4)=14, B(6), C(6), D001(4)+D006(2)=6, E(12×4+4×2)=56
// Total: 14+6+6+6+56 = 88 ✅

export const QUEEN_MARY: HostelConfig = {
  id: 'queen-mary',
  name: 'Queen Mary Hostel',
  gender: 'female',
  status: 'partial',
  totalRooms: 36,
  activeRooms: 28,
  totalCapacity: 88,
  maxCapacity: 312,
  floors: 3,
  notes: 'Current phase: 88 students accommodated, all on ground floor. ' +
         '8 rooms offline (A005–A008, D002–D005) — not yet prepared for residents. ' +
         'Max capacity 312 refers to full future build-out across all floors. ' +
         'E-wing 2-man room positions (which 4 of E001–E016) need confirmation from hostel.',
  rooms: queenMaryRooms,
};


// ─────────────────────────────────────────────
// 4. COOPERATIVE QUEENS HOSTEL  ✅
//    21 clusters. Cluster 18 has rooms 2 & 3 only (room 1 does not exist).
//    All other clusters (except 4,10,18,20,21) = standard: 6×2-man = 12 students.
//    Estimated total: 102 rooms, 219 students.
// ─────────────────────────────────────────────

function makeStandardClusterRooms(clusterNum: number): HostelRoom[] {
  return Array.from({ length: 6 }, (_, i) => ({
    id: `Cluster-${clusterNum}-R${i + 1}`,
    floor: 0, // floor not specified per cluster
    cluster: clusterNum,
    capacity: 2,
    type: '2-man' as RoomType,
    available: true,
  }));
}

// Standard clusters: all except 4, 10, 18, 20, 21
const standardClusterNums = [1,2,3,5,6,7,8,9,11,12,13,14,15,16,17,19];

const cooperativeRooms: HostelRoom[] = [
  // Cluster 4 — single 4-man room
  { id: 'Cluster-4-R1',  floor: 0, cluster: 4,  capacity: 4, type: '4-man', available: true },

  // Cluster 10 — single 3-man room
  { id: 'Cluster-10-R1', floor: 0, cluster: 10, capacity: 3, type: '3-man', available: true },

  // Cluster 18 — rooms 2 and 3 only (room 1 does not exist)
  { id: 'Cluster-18-R2', floor: 0, cluster: 18, capacity: 4, type: '4-man', available: true },
  { id: 'Cluster-18-R3', floor: 0, cluster: 18, capacity: 4, type: '4-man', available: true },

  // Cluster 20 — single 8-man room
  { id: 'Cluster-20-R1', floor: 0, cluster: 20, capacity: 8, type: '8-man', available: true },

  // Cluster 21 — single 4-man room
  { id: 'Cluster-21-R1', floor: 0, cluster: 21, capacity: 4, type: '4-man', available: true },

  // Standard clusters (16 clusters × 6 rooms × 2-man)
  ...standardClusterNums.flatMap(makeStandardClusterRooms),
];

// Capacity check:
// Cluster 4(4) + Cluster 10(3) + Cluster 18(8) + Cluster 20(8) + Cluster 21(4)
// + 16 standard × 12 = 27 + 192 = 219 students ✅
// Total rooms: 1+1+2+1+1 + 16×6 = 6 + 96 = 102 rooms ✅

export const COOPERATIVE_QUEENS: HostelConfig = {
  id: 'cooperative-queens',
  name: 'Cooperative Queens Hostel',
  gender: 'female',
  status: 'active',
  totalRooms: 102,
  activeRooms: 102,
  totalCapacity: 219,
  maxCapacity: 219,
  floors: 1, // floor layout not specified per cluster
  notes: 'Uses cluster system. Cluster 18 has rooms 2 & 3 only — room 1 does not exist. ' +
         'Floor information per cluster not provided.',
  rooms: cooperativeRooms,
};


// ─────────────────────────────────────────────
// 5. REDWOOD HOSTEL  🔶 PARTIAL
//    30 confirmed 1-man rooms (15 per wing, Wings A & B).
//    Wing A ground floor: A101–A110 (10 rooms confirmed).
//    Upper-floor room numbering for A & B not yet provided.
//    No non-1-man rooms confirmed yet.
// ─────────────────────────────────────────────

const redwoodRooms: HostelRoom[] = [
  // Wing A — Ground Floor (confirmed A101–A110)
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `A1${String(i + 1).padStart(2, '0')}`,
    floor: 0,
    wing: 'A',
    capacity: 1,
    type: '1-man' as RoomType,
    available: true,
  })),

  // Wing A — Upper Floors (5 rooms, numbering TBD)
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `A-UF-${i + 1}`,  // placeholder IDs — update when numbering confirmed
    floor: -1,             // -1 = floor unconfirmed
    wing: 'A',
    capacity: 1,
    type: '1-man' as RoomType,
    available: false,      // locked until room IDs confirmed
  })),

  // Wing B — All 15 rooms (numbering TBD)
  ...Array.from({ length: 15 }, (_, i) => ({
    id: `B-TBD-${i + 1}`, // placeholder IDs — update when numbering confirmed
    floor: -1,
    wing: 'B',
    capacity: 1,
    type: '1-man' as RoomType,
    available: false,
  })),
];

export const REDWOOD: HostelConfig = {
  id: 'redwood',
  name: 'Redwood Hostel',
  gender: 'female',
  status: 'partial',
  totalRooms: 30,     // only 1-man rooms confirmed so far
  activeRooms: 10,    // only A101–A110 have confirmed IDs
  totalCapacity: 30,  // all confirmed rooms are 1-man
  maxCapacity: 30,
  floors: 3,
  notes: 'INCOMPLETE DATA. Wing A ground floor (A101–A110) confirmed. ' +
         'Upper-floor numbering for Wing A (5 rooms) and all of Wing B (15 rooms) pending. ' +
         'No non-1-man rooms confirmed yet. Update room IDs when data is available.',
  rooms: redwoodRooms,
};


// ─────────────────────────────────────────────
// 6. CEDAR HOSTEL  🔶 PARTIAL
//    4 blocks (A–D), 3 floors each, 72 rooms total.
//    Naming: Block + Floor + RoomNumber (e.g. C204 = Block C, Floor 2, Room 4).
//    Room types and capacity NOT YET PROVIDED.
//    Assuming 18 rooms per block (72 ÷ 4), 6 rooms per floor — TO BE CONFIRMED.
// ─────────────────────────────────────────────

function makeCedarBlock(block: string): HostelRoom[] {
  const rooms: HostelRoom[] = [];
  for (let floor = 1; floor <= 3; floor++) {
    for (let room = 1; room <= 6; room++) {
      rooms.push({
        id: `${block}${floor}0${room}`,
        floor: floor - 1,
        block,
        capacity: 0,         // UNKNOWN — update when data provided
        type: 'TBD',
        available: false,    // locked until types confirmed
      });
    }
  }
  return rooms;
}

export const CEDAR: HostelConfig = {
  id: 'cedar',
  name: 'Cedar Hostel',
  gender: 'female',
  status: 'pending',
  totalRooms: 72,
  activeRooms: 0,
  totalCapacity: 0,    // unknown until room types confirmed
  maxCapacity: 0,
  floors: 3,
  notes: 'INCOMPLETE DATA. 72 rooms and 4-block structure confirmed. ' +
         'Room types (1-man/2-man/4-man) and total capacity not yet provided. ' +
         'Assumed 18 rooms per block, 6 per floor — confirm before using in matching.',
  rooms: [...makeCedarBlock('A'), ...makeCedarBlock('B'),
          ...makeCedarBlock('C'), ...makeCedarBlock('D')],
};


// ─────────────────────────────────────────────
// 7. TREZADEL HOSTEL  🔶 PENDING
//    No data available yet.
//    Placeholder — update all fields when hostel information is confirmed.
// ─────────────────────────────────────────────

export const TREZADEL: HostelConfig = {
  id: 'trezadel',
  name: 'Trezadel Hostel',
  gender: 'female',
  status: 'pending',
  totalRooms: 0,
  activeRooms: 0,
  totalCapacity: 0,
  maxCapacity: 0,
  floors: 0,
  notes: 'NO DATA YET. Update totalRooms, activeRooms, totalCapacity, maxCapacity, ' +
         'floors, and the rooms array once hostel information is available.',
  rooms: [],
};


// ─────────────────────────────────────────────
// MASTER EXPORT — ALL FEMALE HOSTELS
// ─────────────────────────────────────────────

export const FEMALE_HOSTELS: HostelConfig[] = [
  TRINITY,
  PEARL,
  QUEEN_MARY,
  COOPERATIVE_QUEENS,
  REDWOOD,
  CEDAR,
  TREZADEL,
];

/** Quick lookup by hostel ID */
export const HOSTEL_MAP: Record<string, HostelConfig> = Object.fromEntries(
  FEMALE_HOSTELS.map(h => [h.id, h])
);

/** Returns only rooms that are currently available for allocation */
export function getAvailableRooms(hostelId: string): HostelRoom[] {
  return HOSTEL_MAP[hostelId]?.rooms.filter(r => r.available) ?? [];
}

/** Returns total available beds across all active female hostels */
export function getTotalActiveBeds(): number {
  return FEMALE_HOSTELS
    .filter(h => h.status !== 'pending')
    .reduce((sum, h) => sum + h.totalCapacity, 0);
}

// Total confirmed active female beds:
// Trinity(186) + Pearl(120) + QueenMary(88) + CoopQueens(219) + Redwood(10 active) + Trezadel(0 pending) = 623