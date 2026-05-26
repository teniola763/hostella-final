# Hostella — Matching & Allocation Flow

## 🎯 High-Level Overview

Hostella matches students through a **three-stage process**:

1. **Compatibility scoring** (TOPSIS algorithm)
2. **Stage 1 — Mutual Acceptance** (both must accept to unlock chat)
3. **Stage 2 — Mutual Confirmation** (both must confirm to become roommates → room allocated)

This is a **"date before you marry"** design that reduces post-allocation conflicts.

---

## 📊 Stage 0: Compatibility Scoring (TOPSIS)

### Input data per student
| Source | What's collected |
|---|---|
| Registration | Gender, year, department |
| Personality Quiz | 5 trait tags (Tidy, Night Owl, Studious, etc.) |
| Hostel Preferences | 1-7 preferred hostels (e.g. ["pearl", "trinity"]) |

### TOPSIS algorithm steps

For every same-gender student pair:

```
Step 1 — Normalize personality tags to vectors (1-5 scale)
Step 2 — Apply admin-configured weights to each criterion
Step 3 — Calculate Euclidean distance from ideal (perfect match)
Step 4 — Calculate Euclidean distance from anti-ideal (worst match)
Step 5 — Closeness coefficient: C* = d⁻ / (d⁺ + d⁻)
Step 6 — Factor in hostel preference overlap (Jaccard similarity)
Step 7 — Convert to percentage (0-100)
```

### Hard filters applied
- ❌ Different gender → skip
- ❌ Zero shared hostel preferences → skip
- ❌ Quiz not completed → skip

The top 20 candidates by score are stored in the `matches` table with `status='pending'`.

---

## 🤝 Stage 1: Mutual Acceptance (UNLOCKS CHAT)

This happens on the **student-facing `/matches` page**:

```
Student A views their matches → sees Student B at 87% compatibility
Student A clicks "Accept to Chat" → match.status = 'accepted', mutual_match = false
Student B sees Student A in their matches → also clicks "Accept to Chat"
System detects both accepted → mutual_match = true on BOTH records
💬 Messaging unlocks — both can now chat
```

### What unlocks at this stage
- ✅ Real-time messaging in `/messages`
- ✅ Basic profile visibility (bio, hobbies)
- ❌ Contact info (phone/IG/TikTok) — STILL LOCKED
- ❌ Room allocation — DOES NOT HAPPEN YET

### What if only one accepts?
- Status: `accepted` but `mutual_match=false` → labeled "Waiting" in admin
- The other student is notified via badge counter on the navbar
- If second student rejects → match.status = `rejected`

---

## ✨ Stage 2: Mutual Roommate Confirmation (ALLOCATES ROOM)

After chatting, students decide if they want to be roommates:

```
Student A & B have been chatting in /messages
Student A clicks "Be Roommates" on Student B's chat card
  → roommate_confirmed = true on Student A's record only
  → Notification: "Waiting for Student B to confirm 💕"

Student B clicks "Be Roommates" on Student A's chat card
  → roommate_confirmed = true on Student B's record
  → System detects BOTH confirmed
  → 🎉 Triggers allocateRoom()
  → MatchedRingsBadge animation appears
```

### What unlocks at this stage
- ✅ Room allocated automatically
- ✅ Contact info (phone, Instagram, TikTok) unlocked
- ✅ Dashboard shows roommate + room info
- ✅ Status badge: "Roommates ✨"

---

## 🏠 Auto-Allocation Algorithm

Triggered when `roommate_confirmed = true` on BOTH records:

```
1. Find shared hostel preferences (intersection of both students' picks)
2. Within those hostels, find available rooms with ≥2 free beds
3. Priority order:
   a. Empty 2-man rooms (best — no other roommates)
   b. Partially-filled 4-man+ rooms (acceptable)
   c. Any room with 2+ empty beds (fallback)
4. Create an allocation record (status='allocated')
5. Update room_inventory.occupied += 2
6. Mark both students as housed
```

### What happens if no rooms available?
- Allocation status: `pending`
- Admin can manually override via `/admin/allocations`
- Admin can swap students between rooms in `/admin/hostels`

---

## 👤 Admin Override Powers

The admin has full control via `/admin/matches`:

| Action | Effect |
|---|---|
| Force Approve (✓) | Sets `mutual_match=true`, `roommate_confirmed=true` → skips student consent flow entirely |
| Reject (✗) | Sets `status = 'rejected'` |
| Reset (↻) | Returns to `pending` so students can try again |
| Delete (🗑) | Removes record entirely |
| Override allocation | Moves pair to different room |
| Mark room offline | Removes from available pool (maintenance) |

---

## 🎨 Status Lifecycle

| Status | Visible to | Description |
|---|---|---|
| `pending` | Student | Match suggested, no one accepted yet |
| `waiting` | Both | One side accepted, waiting on the other |
| `chatting` | Both | Both accepted → can message → not roommates yet |
| `roommates ✨` | Both | Both confirmed → room allocated |
| `rejected` | Admin only | Match was declined |

---

## 🔬 Why two-stage instead of one-stage?

| Single Accept (Tinder-style) | Two-Stage (Hostella's choice) |
|---|---|
| One click → instant roommate | Chat first → then commit |
| Fast | Slower but informed |
| Less consent | Stronger consent |
| More regret post-allocation | Less regret post-allocation |
| Mimics dating apps | Mimics real-life decision-making |

**Hostella's two-stage design reduces roommate conflicts** that plague traditional university housing systems by ensuring students actually communicate before committing.

---

## 📈 Real Database Flow Example

**Scenario:** Adaeze (Female, prefers Trinity & Pearl) signs up

```sql
-- 1. Adaeze completes quiz & sets preferences
INSERT INTO questionnaire_responses (user_id, personality_tags)
VALUES ('adaeze-uuid', ['Tidy', 'Night Owl', 'Studious']);

INSERT INTO hostel_preferences (user_id, hostel_ids)
VALUES ('adaeze-uuid', ['trinity', 'pearl']);
```

```typescript
// 2. System auto-generates matches
await generateMatchesForStudent('adaeze-uuid');
// → Finds candidates with Trinity/Pearl prefs
// → Computes TOPSIS for each
// → Inserts top 20 into matches table
```

```sql
-- 3. STAGE 1: Adaeze accepts to chat with Ngozi
UPDATE matches SET status='accepted' WHERE user_id='adaeze' AND matched_user_id='ngozi';

-- 4. Ngozi also accepts → both can chat
UPDATE matches SET status='accepted', mutual_match=true WHERE ...;
-- Messaging is now unlocked but NO room allocation yet

-- 5. They chat in /messages for a few days...

-- 6. STAGE 2: Adaeze decides to be roommates
UPDATE matches SET roommate_confirmed=true, confirmed_at=now()
  WHERE user_id='adaeze' AND matched_user_id='ngozi';

-- 7. Ngozi also confirms → ROOM ALLOCATED 🎉
UPDATE matches SET roommate_confirmed=true, confirmed_at=now() WHERE ...;
INSERT INTO allocations (student1_id, student2_id, hostel_id, room_id, status)
VALUES ('adaeze', 'ngozi', 'trinity', 'A-101', 'allocated');
UPDATE room_inventory SET occupied = occupied + 2 WHERE room_id = 'A-101';

-- ✨ Adaeze and Ngozi are now roommates in Trinity A-101
```

---

## 🎓 Defense talking points

**"How does the matching actually work?"**

> Hostella uses TOPSIS — Technique for Order of Preference by Similarity to Ideal Solution — a Multi-Criteria Decision Making algorithm. For each student pair, it builds a 5-dimensional personality vector from Big Five-derived traits, applies admin-configurable weights, computes Euclidean distances to ideal and anti-ideal solutions, and produces a closeness coefficient that becomes the compatibility percentage. The system uses a **two-stage commitment model**: Stage 1 unlocks messaging so students can verify compatibility through conversation, while Stage 2 confirms the roommate relationship and triggers automatic room allocation. This "date before you marry" design reduces post-allocation conflicts that plague traditional university housing systems.

