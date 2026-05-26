# Hostella — System Architecture

## 🏗️ High-Level Overview

```
┌──────────────────────────────────────────────────────────┐
│                      USER (Browser)                       │
└──────────────────────┬───────────────────────────────────┘
                       │
            ┌──────────▼──────────┐
            │  React Frontend     │
            │  (Vite + TypeScript)│
            └──────────┬──────────┘
                       │
              ┌────────▼─────────┐
              │  Supabase Client │
              │  (JS SDK)        │
              └────────┬─────────┘
                       │
        ┌──────────────▼──────────────┐
        │      Supabase Cloud          │
        ├──────────────────────────────┤
        │ • PostgreSQL Database        │
        │ • Auth (email/password)      │
        │ • Realtime Subscriptions     │
        │ • Storage (avatars)          │
        │ • RLS Policies               │
        │ • SQL Functions (TOPSIS,     │
        │   K-Means, Allocation)       │
        └──────────────────────────────┘
```

## 🔧 Tech Stack Detail

### Frontend
- **React 18** — Component library
- **TypeScript** — Type safety
- **Vite** — Build tool (fast HMR)
- **Tailwind CSS** — Utility styling
- **shadcn/ui** — Pre-built accessible components
- **lucide-react** — Icon library
- **sonner** — Toast notifications
- **react-router-dom** — Client-side routing

### Backend (Supabase)
- **PostgreSQL** — Primary database
- **PL/pgSQL** — Stored procedures for TOPSIS and allocation
- **Row Level Security (RLS)** — Per-user data isolation
- **Realtime** — WebSocket-based live updates for messaging

## 📁 Project Structure

```
hostella-final/
├── src/
│   ├── components/
│   │   ├── layouts/
│   │   │   ├── AppLayout.tsx           # Student-facing sidebar layout
│   │   │   └── AdminLayout.tsx         # Admin dashboard layout
│   │   ├── ui/                         # shadcn/ui components
│   │   ├── MatchedRingsBadge.tsx       # Stage 2 celebration animation
│   │   └── RoomLayout.tsx              # Visual bed-by-bed room renderer
│   │
│   ├── contexts/
│   │   ├── AuthContext.tsx             # Supabase auth wrapper
│   │   └── ThemeContext.tsx            # Gender-based theming
│   │
│   ├── lib/
│   │   ├── theme.ts                    # useThemeTokens() hook
│   │   ├── avatar.ts                   # Avatar upload to Supabase Storage
│   │   ├── allocation.ts               # Client-side allocation helpers
│   │   └── topsis.ts                   # TOPSIS algorithm (TypeScript ref)
│   │
│   ├── pages/
│   │   ├── LandingPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── Register.tsx
│   │   ├── ForgotPasswordPage.tsx
│   │   ├── QuestionnairePage.tsx       # Personality quiz
│   │   ├── SuccessPage.tsx
│   │   ├── HostelPreferencesPage.tsx   # Step 1: pick hostels
│   │   ├── RoomTypePreferencesPage.tsx # Step 2: pick room types
│   │   ├── DashboardPage.tsx           # Main student dashboard
│   │   ├── MatchesPage.tsx             # Two-stage match flow UI
│   │   ├── MessagesPage.tsx            # Real-time chat
│   │   ├── MyProfilePage.tsx           # Edit own profile
│   │   ├── MatchProfilePage.tsx        # View other student's profile
│   │   │
│   │   ├── AdminLoginPage.tsx
│   │   ├── AdminDashboardPage.tsx
│   │   ├── AdminStudentsPage.tsx
│   │   ├── AdminHostelsPage.tsx
│   │   ├── AdminAllocationsPage.tsx
│   │   ├── AdminMatchesPage.tsx
│   │   └── AdminSettingsPage.tsx
│   │
│   ├── db/
│   │   └── supabase.ts                 # Supabase client config
│   │
│   ├── types/
│   │   └── types.ts                    # TypeScript interfaces
│   │
│   └── routes.tsx                      # Application routing
│
├── docs/                                # This documentation
└── public/                              # Static assets
```

## 🗄️ Database Schema

### Core Tables

**profiles**
| Column | Type | Notes |
|---|---|---|
| id | uuid (PK) | Matches auth.users.id |
| full_name | text | |
| student_id | text | PAU ID |
| department | text | |
| year | text | 100L–500L |
| gender | text | 'female' or 'male' |
| role | text | 'user' or 'admin' |
| avatar_url | text | Supabase Storage URL |
| bio | text | |
| hobbies | text[] | |
| phone, instagram_handle, tiktok_handle | text | Privacy-locked |
| cluster_id | int | K-Means cluster (1-4) |

**questionnaire_responses**
| Column | Type | Notes |
|---|---|---|
| user_id | uuid (FK) | |
| personality_tags | text[] | e.g. ['Night Owl', 'Tidy', 'Social'] |

**hostel_preferences**
| Column | Type | Notes |
|---|---|---|
| user_id | uuid (FK) | |
| hostel_ids | text[] | e.g. ['trinity', 'pearl'] |
| room_types | text[] | e.g. ['2-man', '3-man'] |
| is_flexible | boolean | |

**room_inventory**
| Column | Type | Notes |
|---|---|---|
| id | uuid (PK) | |
| hostel_id | text | e.g. 'trinity' |
| room_id | text | e.g. 'A-101' |
| room_type | text | '1-man' through '8-man' |
| total_capacity | int | 1-8 |
| occupied | int | 0 to total_capacity |
| available | boolean | False = under maintenance |

**matches**
| Column | Type | Notes |
|---|---|---|
| user_id | uuid (FK) | The viewing student |
| matched_user_id | uuid (FK) | The other student |
| score | int | 40-99 (TOPSIS closeness coefficient × 100) |
| status | text | 'pending', 'accepted', 'rejected' |
| mutual_match | boolean | Both accepted (Stage 1) |
| roommate_confirmed | boolean | Both confirmed roommate (Stage 2) |
| confirmed_at | timestamptz | |

**allocations**
| Column | Type | Notes |
|---|---|---|
| student1_id | uuid (FK) | |
| student2_id | uuid (FK) | |
| hostel_id | text | |
| room_id | text | |
| status | text | 'allocated' or 'pending' |
| allocated_at | timestamptz | |

**messages**
| Column | Type | Notes |
|---|---|---|
| id | uuid (PK) | |
| sender_id | uuid (FK) | |
| receiver_id | uuid (FK) | |
| content | text | |
| read | boolean | |
| created_at | timestamptz | |

## 🔒 Security Model (Row Level Security)

Hostella uses Postgres Row Level Security (RLS) for fine-grained data access:

```sql
-- Profiles: Anyone authenticated can read, only owner can edit
"Authenticated can read profiles": SELECT for authenticated
"Users update own profile": UPDATE where auth.uid() = id

-- Matches: Users see only their own, can update both sides
"Users read own matches": SELECT where user_id = auth.uid()
"Users update own matches": UPDATE where user_id = auth.uid()
"Users update mirror matches": UPDATE where matched_user_id = auth.uid()

-- Messages: Sender or receiver can read
"Users read own messages": SELECT where sender_id = auth.uid() OR receiver_id = auth.uid()
```

## 📊 Data Flow Examples

### New student signup → first match

```
1. Register → auth.users + profiles created
2. Questionnaire → questionnaire_responses inserted
3. Hostel picker → hostel_preferences upserted
4. Room type picker → hostel_preferences.room_types updated
5. Database trigger fires: generate_matches_for_user()
   ↓
   • K-Means assigns cluster_id
   • TOPSIS scores all compatible same-gender candidates
   • Bidirectional matches inserted (both sides see each other)
6. User redirected to Dashboard → sees Top Matches
```

### Two students confirm roommates

```
1. Student A clicks "Accept to Chat" → matches.status = 'accepted'
2. Student B clicks "Accept to Chat" → mutual_match = true on both rows
   • Stage 1 celebration modal appears
   • Messaging unlocks for the pair
3. They chat in /messages (real-time WebSocket)
4. Student A clicks "Be Roommates" → roommate_confirmed = true (my row)
5. Student B clicks "Be Roommates" → roommate_confirmed = true (their row)
   • allocate_room_for_pair() RPC fires
   • Smart fill picks best room based on group compatibility
   • allocations row created
   • room_inventory.occupied += 2
   • Stage 2 rings badge appears with room info
6. Both students see Your Room card on dashboard
```

## ⚡ Performance Optimizations

| Optimization | Where | Impact |
|---|---|---|
| Database indexes on `matches`, `messages`, `profiles` | Migration `13_performance_indexes.sql` | Query time reduced from 3s → <1s |
| Match limit of 30 per page | `MatchesPage`, `DashboardPage` | Prevents UI lag with 1700+ students |
| Optimistic UI for messaging | `MessagesPage` | Instant message appearance |
| Local state clear for unread badges | `MessagesPage` | Badge disappears before DB write |
| Batch profile fetches | `MessagesPage` | Single `.in('id', [...])` instead of N queries |
| Background match generation | Database trigger | UI doesn't wait for matching |