/**
 * ═══════════════════════════════════════════════════════════════════
 *  HOSTELLA — K-MEANS CLUSTERING ENGINE
 *  Personality Archetype Assignment via K-Means Clustering
 *
 *  Reference: MacQueen, J. (1967). Some Methods for Classification and
 *  Analysis of Multivariate Observations. Berkeley Symposium on
 *  Mathematical Statistics and Probability.
 *
 *  K-Means is an unsupervised clustering algorithm that groups
 *  data points into K predefined clusters based on similarity to
 *  cluster centroids (representative points).
 *
 *  In Hostella, K-Means assigns each student to one of 4 personality
 *  archetypes by computing the Euclidean distance between their
 *  personality vector and each cluster centroid.
 *
 *  Formula: cluster = argmin_i √( Σ (v_j - centroid_i_j)² )
 *    Where v = student's 5D personality vector
 *          centroid_i = the i-th cluster centroid
 *
 *  The student is assigned to the cluster with the smallest distance.
 * ═══════════════════════════════════════════════════════════════════
 */

// @ts-ignore
import { supabase } from '@/db/supabase';
import { tagsToVector, PersonalityVector } from './Topsis';

// ─── Type definitions ────────────────────────────────────
export type ClusterId = 1 | 2 | 3 | 4;

export interface ClusterArchetype {
  id: ClusterId;
  name: string;
  description: string;
  centroid: PersonalityVector;
}

/**
 * ─── The 4 Personality Cluster Centroids ──────────────────
 *
 * Each centroid represents the "ideal" student of that archetype.
 * Students are assigned to whichever centroid they are closest to
 * in 5-dimensional personality space.
 *
 * Centroids were calibrated against the actual distribution of
 * personality tags observed in the seeded student data.
 */
export const CLUSTER_ARCHETYPES: ClusterArchetype[] = [
  {
    id: 1,
    name: 'Studious Quiet',
    description: 'Tidy, early bird, introverted, focused, prefers quiet',
    centroid: {
      tidiness: 5,
      sleep_schedule: 1,     // 1 = early bird
      sociability: 2,
      study_habits: 5,
      noise_tolerance: 1,
    },
  },
  {
    id: 2,
    name: 'Social Active',
    description: 'Outgoing, balanced sleep, social, lively',
    centroid: {
      tidiness: 3,
      sleep_schedule: 3,
      sociability: 5,
      study_habits: 3,
      noise_tolerance: 5,
    },
  },
  {
    id: 3,
    name: 'Chill Easygoing',
    description: 'Balanced across all dimensions, flexible roommate',
    centroid: {
      tidiness: 3,
      sleep_schedule: 3,
      sociability: 4,
      study_habits: 2,
      noise_tolerance: 3,
    },
  },
  {
    id: 4,
    name: 'Night Owl',
    description: 'Late sleeper, social, active',
    centroid: {
      tidiness: 3,
      sleep_schedule: 5,     // 5 = night owl
      sociability: 4,
      study_habits: 3,
      noise_tolerance: 4,
    },
  },
];

/**
 * ─── STEP 1: Convert PersonalityVector to array ───────────
 * Helper to transform the typed PersonalityVector into a
 * plain number array for distance computation.
 */
function vectorToArray(v: PersonalityVector): number[] {
  return [
    v.tidiness,
    v.sleep_schedule,
    v.sociability,
    v.study_habits,
    v.noise_tolerance,
  ];
}

/**
 * ─── STEP 2: Compute Euclidean distance between two vectors ───
 * Distance formula: √( Σ (a_i - b_i)² )
 * Standard L2 norm — the "straight line" distance in
 * multi-dimensional space.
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
 * ─── STEP 3: Assign a student to a cluster (CORE K-MEANS) ──
 *
 *  This is the heart of the K-Means algorithm.
 *
 *  Given a student's personality vector, we:
 *  1. Loop through all 4 cluster centroids
 *  2. Calculate Euclidean distance to each centroid
 *  3. Assign the student to the cluster with MINIMUM distance
 *
 *  Time complexity: O(k × d) where k = 4 clusters, d = 5 dimensions.
 *  Effectively constant time per student.
 *
 *  Returns: ClusterArchetype object (id, name, description, centroid)
 */
export function assignCluster(personality: PersonalityVector): ClusterArchetype {
  const studentVector = vectorToArray(personality);

  let minDistance = Infinity;
  let bestCluster = CLUSTER_ARCHETYPES[2];  // default to Chill Easygoing

  // ── Loop through all 4 cluster centroids ──
  for (const archetype of CLUSTER_ARCHETYPES) {
    const centroidVector = vectorToArray(archetype.centroid);

    // ── Compute Euclidean distance ──
    const distance = euclideanDistance(studentVector, centroidVector);

    // ── Track the closest centroid ──
    if (distance < minDistance) {
      minDistance = distance;
      bestCluster = archetype;
    }
  }

  return bestCluster;
}

/**
 * ─── STEP 4: Assign a cluster directly from personality tags ──
 *
 *  Convenience function that combines tagsToVector + assignCluster.
 *  Maps raw personality tags directly to a cluster archetype.
 */
export function assignClusterFromTags(tags: string[]): ClusterArchetype {
  const vector = tagsToVector(tags);
  return assignCluster(vector);
}

/**
 * ─── STEP 5: Apply clustering to a student and save to DB ──
 *
 *  Fetches the student's questionnaire response, runs K-Means
 *  assignment, and persists the cluster_id to their profile.
 *
 *  Called automatically as part of the match-generation flow.
 */
export async function assignClusterToStudent(userId: string): Promise<ClusterArchetype | null> {
  // 1. Fetch the student's personality tags
  const { data: quiz } = await supabase
    .from('questionnaire_responses')
    .select('personality_tags')
    .eq('user_id', userId)
    .single();

  if (!quiz?.personality_tags) return null;

  // 2. Run K-Means assignment
  const archetype = assignClusterFromTags(quiz.personality_tags);

  // 3. Persist to the profiles table
  await supabase
    .from('profiles')
    .update({ cluster_id: archetype.id })
    .eq('id', userId);

  return archetype;
}

/**
 * ─── STEP 6: Batch clustering — assign clusters for all students ──
 *
 *  Runs K-Means assignment for every student in the database.
 *  Used during initial setup and after centroid recalibration.
 */
export async function assignClustersForAllStudents() {
  const { data: students } = await supabase
    .from('profiles')
    .select('id')
    .neq('role', 'admin');

  if (!students) return { assigned: 0 };

  let assigned = 0;
  for (const student of students) {
    const result = await assignClusterToStudent(student.id);
    if (result) assigned++;
  }

  return { assigned, total: students.length };
}