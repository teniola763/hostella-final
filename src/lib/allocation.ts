/**
 * allocation.ts
 * Mutual-match auto-allocation engine.
 *
 * Flow:
 *  1. User A accepts User B  → match status A→B: 'accepted'
 *  2. User B accepts User A  → match status B→A: 'accepted'
 *  3. confirmMutualMatch()   → detects both 'accepted' → triggers allocation
 *  4. allocateRoom()         → picks best room in a SHARED preferred hostel
 *  5. Returns the allocation (hostel + room) for the UI to display
 */
// @ts-ignore
import { supabase } from '@/db/supabase';

export interface AllocationResult {
  success: boolean;
  hostel_id?: string;
  room_id?: string;
  room_type?: string;
  message?: string;
}

/**
 * Returns the list of hostel IDs both users have in their preferences.
 * If either user is flexible, returns the OTHER user's preferences.
 * If both flexible, returns empty array (caller falls back to all hostels).
 */
async function getSharedHostels(userA: string, userB: string): Promise<string[]> {
  const { data: prefs } = await supabase
    .from('hostel_preferences')
    .select('user_id, hostel_ids, is_flexible')
    .in('user_id', [userA, userB]);

  if (!prefs || prefs.length < 2) return [];

  const a = prefs.find((p: any) => p.user_id === userA);
  const b = prefs.find((p: any) => p.user_id === userB);
  if (!a || !b) return [];

  if (a.is_flexible && b.is_flexible) return [];
  if (a.is_flexible) return b.hostel_ids;
  if (b.is_flexible) return a.hostel_ids;

  return a.hostel_ids.filter((h: string) => b.hostel_ids.includes(h));
}

/**
 * Picks the best available room across the given hostels.
 * Preference order:
 *  1. 2-man rooms (perfect for two roommates)
 *  2. 4-man rooms (with 2 beds already free)
 *  3. Anything with 2+ beds free
 */
async function findBestRoom(hostelIds: string[]): Promise<{
  hostel_id: string;
  room_id: string;
  room_type: string;
} | null> {
  if (hostelIds.length === 0) return null;

  // Get all available rooms in the preferred hostels with 2+ beds free
  const { data: rooms } = await supabase
    .from('room_inventory')
    .select('*')
    .in('hostel_id', hostelIds)
    .eq('available', true);

  if (!rooms || rooms.length === 0) return null;

  const withSpace = rooms.filter(
    (r: any) => r.total_capacity - r.occupied >= 2
  );
  if (withSpace.length === 0) return null;

  // Prefer 2-man rooms (perfect roommate match)
  const twoMan = withSpace.filter((r: any) => r.room_type === '2-man' && r.occupied === 0);
  if (twoMan.length > 0) {
    const r = twoMan[0];
    return { hostel_id: r.hostel_id, room_id: r.room_id, room_type: r.room_type };
  }

  // Otherwise pick the room with the smallest current vacancy match
  withSpace.sort((a: any, b: any) =>
    (a.total_capacity - a.occupied) - (b.total_capacity - b.occupied)
  );
  const r = withSpace[0];
  return { hostel_id: r.hostel_id, room_id: r.room_id, room_type: r.room_type };
}

/**
 * Allocates two students to a room and updates the inventory.
 */
export async function allocateRoom(
  studentA: string,
  studentB: string
): Promise<AllocationResult> {
  // Already allocated?
  const { data: existing } = await supabase
    .from('allocations')
    .select('*')
    .or(`and(student1_id.eq.${studentA},student2_id.eq.${studentB}),and(student1_id.eq.${studentB},student2_id.eq.${studentA})`)
    .maybeSingle();

  if (existing && existing.room_id) {
    return {
      success: true,
      hostel_id: existing.hostel_id,
      room_id: existing.room_id,
      message: 'Already allocated',
    };
  }

  // Find shared hostels
  const shared = await getSharedHostels(studentA, studentB);

  // Pick room
  const room = await findBestRoom(shared);
  if (!room) {
    return {
      success: false,
      message: shared.length === 0
        ? 'No shared hostel preferences. Please update your preferences.'
        : 'No available rooms in your shared hostels. Added to waitlist.',
    };
  }

  // Increment occupancy by 2
  await supabase
    .from('room_inventory')
    .update({ occupied: 2 })
    .eq('hostel_id', room.hostel_id)
    .eq('room_id', room.room_id);

  // Save or update allocation
  if (existing) {
    await supabase
      .from('allocations')
      .update({
        hostel_id: room.hostel_id,
        room_id: room.room_id,
        status: 'allocated',
        allocated_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
  } else {
    await supabase.from('allocations').insert({
      student1_id: studentA,
      student2_id: studentB,
      hostel_id: room.hostel_id,
      room_id: room.room_id,
      status: 'allocated',
    });
  }

  return { success: true, ...room };
}

/**
 * Called whenever a user accepts a match.
 * If the OTHER side has also accepted, triggers auto-allocation.
 */
export async function confirmMutualMatch(
  myUserId: string,
  otherUserId: string
): Promise<AllocationResult | null> {
  // Did the other person already accept us?
  const { data: theirMatch } = await supabase
    .from('matches')
    .select('id, status')
    .eq('user_id', otherUserId)
    .eq('matched_user_id', myUserId)
    .maybeSingle();

  if (!theirMatch || theirMatch.status !== 'accepted') {
    return null; // Wait for the other side
  }

  // Both accepted → mark as mutual and allocate
  await supabase
    .from('matches')
    .update({ mutual_match: true })
    .or(`and(user_id.eq.${myUserId},matched_user_id.eq.${otherUserId}),and(user_id.eq.${otherUserId},matched_user_id.eq.${myUserId})`);

  return allocateRoom(myUserId, otherUserId);
}

/**
 * Fetches the current allocation for a user (if any).
 */
export async function getMyAllocation(userId: string) {
  const { data } = await supabase
    .from('allocations')
    .select(`*,
      partner1:student1_id (id, full_name, department, year, gender),
      partner2:student2_id (id, full_name, department, year, gender)`)
    .or(`student1_id.eq.${userId},student2_id.eq.${userId}`)
    .eq('status', 'allocated')
    .maybeSingle();

  if (!data) return null;

  const partner = data.student1_id === userId ? data.partner2 : data.partner1;
  return { ...data, partner };
}