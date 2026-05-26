/**
 * ═══════════════════════════════════════════════════════════════════
 *  HOSTELLA — TOPSIS COMPATIBILITY ENGINE
 *  Technique for Order of Preference by Similarity to Ideal Solution
 *
 *  Reference: Hwang, C-L. & Yoon, K. (1981). Multiple Attribute Decision
 *  Making: Methods and Applications. Springer-Verlag.
 *
 *  TOPSIS finds the best alternative by measuring how close it is to
 *  the ideal solution and how far from the anti-ideal solution.
 *
 *  Closeness score C* = d⁻ / (d⁺ + d⁻)
 *    Where d⁺ = Euclidean distance from ideal
 *          d⁻ = Euclidean distance from anti-ideal
 *
 *  Higher C* = better match (range 0 to 1, scaled to 0-100%)
 * ═══════════════════════════════════════════════════════════════════
 */

// @ts-ignore
import { supabase } from '@/db/supabase';

// ─── Type definitions ────────────────────────────────────
export interface PersonalityVector {
  tidiness: number;       // 1-5 scale (1 = very messy, 5 = very tidy)
  sleep_schedule: number; // 1-5 (1 = early bird, 5 = night owl)
  sociability: number;    // 1-5 (1 = introverted, 5 = outgoing)
  study_habits: number;   // 1-5 (1 = easygoing, 5 = studious)
  noise_tolerance: number;// 1-5 (1 = quiet, 5 = loud-ok)
}

export interface MatchWeights {
  tidiness: number;
  sleep_schedule: number;
  sociability: number;
  study_habits: number;
  noise_tolerance: number;
  hostel_overlap: number;
}

/**
 * Default weights — can be overridden by admin in Settings page.
 * Sum must equal 1.0 (i.e. 100% weight distribution).
 */
export const DEFAULT_WEIGHTS: MatchWeights = {
  tidiness: 0.20,
  sleep_schedule: 0.15,
  sociability: 0.15,
  study_habits: 0.20,
  noise_tolerance: 0.10,
  hostel_overlap: 0.20,
};

/**
 * ─── STEP 1: Normalize a value to 0-1 range ───────────────
 * For Likert-scale (1-5) values, this converts to (0, 1).
 * Required because TOPSIS needs comparable units across criteria.
 */
function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0.5;
  return (value - min) / (max - min);
}

/**
 * ─── STEP 2: Compute Euclidean distance between two vectors ───
 * Distance formula: √( Σ (a_i - b_i)² )
 * This is the standard L2 norm — the "straight line" distance
 * between two points in multi-dimensional space.
 */
function euclideanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error('Vector length mismatch');
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * ─── STEP 3: Compute compatibility score between two students ───
 *
 *  For roommate matching, we want students who are SIMILAR
 *  (not opposite). So the "ideal" is having identical traits.
 *  We measure how close two students' personality vectors are,
 *  then apply TOPSIS-style closeness scoring.
 *
 *  Returns score from 0 to 100.
 */
export function computeTopsisScore(
  studentA: PersonalityVector,
  studentB: PersonalityVector,
  hostelOverlapRatio: number,  // 0-1, fraction of shared preferred hostels
  weights: MatchWeights = DEFAULT_WEIGHTS,
): number {
  // ── Build weighted-normalized vectors for each criterion ──
  // Each dimension scaled to 0-1 then multiplied by its weight

  const criteriaA = [
    normalize(studentA.tidiness, 1, 5)        * weights.tidiness,
    normalize(studentA.sleep_schedule, 1, 5)  * weights.sleep_schedule,
    normalize(studentA.sociability, 1, 5)     * weights.sociability,
    normalize(studentA.study_habits, 1, 5)    * weights.study_habits,
    normalize(studentA.noise_tolerance, 1, 5) * weights.noise_tolerance,
  ];
  const criteriaB = [
    normalize(studentB.tidiness, 1, 5)        * weights.tidiness,
    normalize(studentB.sleep_schedule, 1, 5)  * weights.sleep_schedule,
    normalize(studentB.sociability, 1, 5)     * weights.sociability,
    normalize(studentB.study_habits, 1, 5)    * weights.study_habits,
    normalize(studentB.noise_tolerance, 1, 5) * weights.noise_tolerance,
  ];

  // ── Define ideal & anti-ideal solutions ──
  // Ideal: A and B have identical traits (zero difference)
  // Anti-ideal: A and B maximally different
  // For each dimension i:
  //   ideal_i = same as A's value (perfect match)
  //   anti_ideal_i = max difference possible at that dimension
  const ideal = criteriaA;
  const antiIdeal = criteriaA.map((val, i) => {
    // Reflect across the midpoint to get max-distance counterpart
    const midpoint = 0.5 * Object.values(weights)[i];
    return val > midpoint ? 0 : Object.values(weights)[i];
  });

  // ── Compute Euclidean distances ──
  const dPlus  = euclideanDistance(criteriaB, ideal);       // distance from ideal
  const dMinus = euclideanDistance(criteriaB, antiIdeal);   // distance from anti-ideal

  // ── Compute closeness coefficient C* ──
  // C* = d⁻ / (d⁺ + d⁻)
  // Closer to 1 = better match
  let closeness = 0;
  if (dPlus + dMinus > 0) {
    closeness = dMinus / (dPlus + dMinus);
  }

  // ── Factor in hostel preference overlap ──
  // Even if personalities match, students must share hostel preferences
  // Multiply personality closeness by (hostel_overlap × hostel_weight + (1 - hostel_weight))
  // This preserves match score when overlap is high, dampens when low
  const hostelFactor = hostelOverlapRatio * weights.hostel_overlap +
                       (1 - weights.hostel_overlap);

  const finalScore = closeness * hostelFactor;

  // ── Convert to percentage (0-100) ──
  return Math.round(finalScore * 100);
}

/**
 * ─── STEP 4: Calculate hostel overlap ratio ───────────────
 * Returns the Jaccard similarity of two students' hostel preferences:
 *   |A ∩ B| / |A ∪ B|
 * 1.0 = identical preferences, 0.0 = no overlap
 */
export function computeHostelOverlap(hostelsA: string[], hostelsB: string[]): number {
  if (hostelsA.length === 0 || hostelsB.length === 0) return 0;
  const setA = new Set(hostelsA);
  const setB = new Set(hostelsB);
  const intersection = [...setA].filter(h => setB.has(h));
  const union = new Set([...setA, ...setB]);
  return intersection.length / union.size;
}

/**
 * ─── STEP 5: Convert personality tags into a vector ──────
 * Maps qualitative tags like "Tidy", "Night Owl" into the
 * numeric PersonalityVector used by TOPSIS.
 */
export function tagsToVector(tags: string[]): PersonalityVector {
  // Defaults to neutral (3) on all dimensions
  const vec: PersonalityVector = {
    tidiness: 3, sleep_schedule: 3, sociability: 3,
    study_habits: 3, noise_tolerance: 3,
  };

  const tagMap: Record<string, Partial<PersonalityVector>> = {
    'Tidy':         { tidiness: 5 },
    'Organized':    { tidiness: 5 },
    'Messy':        { tidiness: 1 },
    'Night Owl':    { sleep_schedule: 5 },
    'Early Bird':   { sleep_schedule: 1 },
    'Social':       { sociability: 5 },
    'Outgoing':     { sociability: 5 },
    'Sociable':     { sociability: 5 },
    'Introverted':  { sociability: 1 },
    'Reserved':     { sociability: 1 },
    'Quiet':        { noise_tolerance: 1, sociability: 2 },
    'Studious':     { study_habits: 5 },
    'Focused':      { study_habits: 5 },
    'Disciplined':  { study_habits: 5 },
    'Easygoing':    { study_habits: 2 },
    'Chill':        { study_habits: 2, noise_tolerance: 3 },
    'Active':       { noise_tolerance: 4, sociability: 4 },
    'Sporty':       { noise_tolerance: 4 },
    'Tech-savvy':   { study_habits: 4 },
  };

  for (const tag of tags) {
    const mods = tagMap[tag];
    if (mods) Object.assign(vec, { ...vec, ...mods });
  }

  return vec;
}

/**
 * ─── STEP 6: Main entry — compute matches for a student ──
 *
 *  For a given student, finds all same-gender students with at least
 *  one shared hostel preference, computes TOPSIS scores, and writes
 *  the top 20 matches to the matches table.
 */
export async function generateMatchesForStudent(userId: string, weights = DEFAULT_WEIGHTS) {
  // 1. Get this student's data
  const { data: me } = await supabase
    .from('profiles')
    .select('id, gender')
    .eq('id', userId)
    .single();
  if (!me) return { error: 'Student not found', matches: [] };

  const { data: myQuiz } = await supabase
    .from('questionnaire_responses')
    .select('personality_tags')
    .eq('user_id', userId)
    .single();
  if (!myQuiz) return { error: 'Quiz not completed', matches: [] };

  const { data: myPrefs } = await supabase
    .from('hostel_preferences')
    .select('hostel_ids')
    .eq('user_id', userId)
    .single();
  if (!myPrefs) return { error: 'No hostel preferences set', matches: [] };

  const myVector = tagsToVector(myQuiz.personality_tags || []);

  // 2. Get all candidate same-gender students who completed quiz + have prefs
  const { data: candidates } = await supabase
    .from('profiles')
    .select(`
      id, full_name, gender,
      questionnaire_responses(personality_tags),
      hostel_preferences(hostel_ids)
    `)
    .eq('gender', (me as any).gender)
    .neq('id', userId)
    .neq('role', 'admin');

  if (!candidates) return { error: 'No candidates', matches: [] };

  // 3. Score each candidate using TOPSIS
  const scored = candidates
    .filter((c: any) =>
      c.questionnaire_responses?.length > 0 &&
      c.hostel_preferences?.length > 0
    )
    .map((c: any) => {
      const cVector  = tagsToVector(c.questionnaire_responses[0].personality_tags || []);
      const cHostels = c.hostel_preferences[0].hostel_ids || [];
      const overlap  = computeHostelOverlap(myPrefs.hostel_ids || [], cHostels);

      // Hard filter: skip students with zero hostel overlap
      if (overlap === 0) return null;

      const score = computeTopsisScore(myVector, cVector, overlap, weights);
      return { id: c.id, name: c.full_name, score, overlap };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, 20);  // top 20 matches

  // 4. Save top matches to the database
  const inserts = scored.map((m: any) => ({
    user_id: userId,
    matched_user_id: m.id,
    score: m.score,
    status: 'pending',
    mutual_match: false,
  }));

  // Clear old pending matches first
  await supabase
    .from('matches')
    .delete()
    .eq('user_id', userId)
    .eq('status', 'pending');

  if (inserts.length > 0) {
    await supabase.from('matches').insert(inserts);
  }

  return {
    error: null,
    matches: scored,
    debug: {
      candidatesConsidered: candidates.length,
      validCandidates: scored.length,
      myVector,
      weights,
    },
  };
}