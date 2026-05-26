# Hostella — Setup & Migration Guide

## 🛠️ Local Development Setup

### Prerequisites
- Node.js 18+ (`node --version`)
- npm or pnpm
- Supabase account (free tier works)
- Modern browser (Chrome, Firefox, Safari, Edge)

### Step 1: Clone the project
```bash
git clone <your-repo-url>
cd hostella-final
```

### Step 2: Install dependencies
```bash
npm install
```

### Step 3: Environment variables

Create a `.env.local` file in the project root:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

Get these from your Supabase project → Settings → API.

### Step 4: Run the dev server
```bash
npm run dev
```

Opens at `http://localhost:5173`.

### Step 5: Build for production
```bash
npm run build
npm run preview
```

---

## 🗄️ Database Migration Order

Run these SQL files in your Supabase SQL Editor **in this exact order**:

| # | File | Purpose |
|---|---|---|
| 1 | `01_create_tables.sql` | Profiles, questionnaire_responses, hostel_preferences |
| 2 | `02_create_matches.sql` | Matches and allocations tables |
| 3 | `03_create_messages.sql` | Real-time messaging table |
| 4 | `04_seed_hostels.sql` | 13 PAU hostels (Trinity, Pearl, Faith, etc.) |
| 5 | `05_seed_rooms.sql` | Room inventory across all hostels |
| 6 | `06_create_rls.sql` | Row Level Security policies |
| 7 | `07_seed_admin.sql` | Default admin account (admin@miaoda.com) |
| 8 | `08_seed_students.sql` | ~1700 test students with profiles |
| 9 | `09_seed_questionnaires.sql` | Personality tags for test students |
| 10 | `10_seed_preferences.sql` | Hostel preferences for test students |
| 11 | `11_seed_matches.sql` | Pre-computed match records |
| 12 | `12_two_stage_match.sql` | Adds `roommate_confirmed` + `confirmed_at` |
| 13 | `13_performance_indexes.sql` | Indexes for messages/matches/profiles |
| 14 | `14_auto_match_function_v2.sql` | Bidirectional match generation |
| 15 | `15_auto_match_trigger.sql` | Auto-match on hostel_prefs insert |
| 16 | `16_backfill_all_matches.sql` | Backfill any missing matches |
| 17 | `17_smart_room_allocation.sql` | Allocation with priority |
| 18 | `18_topsis_clustering.sql` | TOPSIS MCDM + K-Means |
| 19 | `19_room_type_preferences.sql` | Adds room_types column |
| 20 | `20_recalibrated_clustering.sql` | Cluster centroids for actual tags |
| 21 | `21_populate_room_types.sql` | Distributes realistic room types per hostel |
| 22 | `22_smart_fill.sql` | Smart fill with group compatibility |

---

## 🔐 Default Credentials

After running `07_seed_admin.sql`:
- **Email:** `admin@miaoda.com`
- **Password:** `[set in seed file]`

After running `08_seed_students.sql`:
- Students have emails like `firstname.lastname@pau.edu.ng`
- Default password: `password123`

---

## ✅ Verification Queries

After all migrations, verify with these:

### Check students seeded
```sql
select count(*) from profiles where role != 'admin';
-- Expected: ~1700
```

### Check rooms seeded
```sql
select count(*), sum(total_capacity) as beds from room_inventory;
-- Expected: ~800 rooms, 1832 beds
```

### Check matches exist
```sql
select count(*) from matches;
-- Expected: 100,000+ pre-computed matches
```

### Check cluster distribution
```sql
select cluster_id, count(*) from profiles where role != 'admin' group by cluster_id;
-- Expected: ~400 students per cluster
```

### Check room type distribution
```sql
select hostel_id, room_type, count(*) from room_inventory group by hostel_id, room_type order by hostel_id;
-- Expected: mix of 1-8 man rooms per hostel
```

---

## 🚀 Deployment Notes

### Frontend (Vercel/Netlify)
1. Connect your GitHub repo
2. Set environment variables in the dashboard
3. Build command: `npm run build`
4. Output directory: `dist`

### Backend (Supabase)
- No deployment needed — Supabase is cloud-hosted
- For production, upgrade to paid tier for:
  - More database storage
  - More realtime connections
  - Custom domains
  - Backup retention

---

## 🐛 Troubleshooting

### "No matches showing"
- Verify hostel_preferences exists for the user
- Verify questionnaire_responses exists
- Run: `select generate_matches_for_user('user-uuid-here')`

### "Room layout not showing"
- Verify allocation exists in `allocations` table
- Verify `roommate_confirmed = true` on both matches
- Verify `room_type` is set in `room_inventory`

### "Stage 1 modal not appearing"
- Check `mutual_match = true` on BOTH rows in matches
- Hard refresh browser (Cmd+Shift+R)
- Check console for errors

### "Boys seeing girls hostels (or vice versa)"
- AuthContext race condition
- HostelPreferencesPage fetches gender directly from DB
- Verify `profiles.gender` is set correctly

### "Messages not real-time"
- Verify Supabase Realtime is enabled in project settings
- Check messages table has Realtime publication enabled
- Browser must allow WebSocket connections

---

## 📦 Project Dependencies

Key dependencies in `package.json`:
- `react ^18.x`
- `react-router-dom ^6.x`
- `@supabase/supabase-js`
- `tailwindcss`
- `lucide-react`
- `sonner` (toasts)
- shadcn/ui components (button, dialog, etc.)