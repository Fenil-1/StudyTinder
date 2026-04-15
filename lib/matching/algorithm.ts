/**
 * StudySync Matching Algorithm
 *
 * Weighted scoring system (total = 100 points):
 *   - Subject overlap:       40 pts  (most important — same subjects = core compatibility)
 *   - Availability overlap:  30 pts  (must be free at same time to actually study)
 *   - Skill complementarity: 20 pts  (Advanced+Beginner = mentorship; same level = peer study)
 *   - Goal alignment:        10 pts  (same goals = focused sessions)
 *
 * Skill scoring rationale:
 *   - Same level:            full 20 pts (peer learning)
 *   - One level apart:       15 pts (slight mismatch but workable)
 *   - Two levels apart:      20 pts (Advanced+Beginner = ideal mentorship pair)
 *   This creates a U-curve: same level and max-diff both score high.
 */

import { IUserDocument } from "@/models/User";

export interface ScoreBreakdown {
  subjectScore: number;
  availabilityScore: number;
  skillScore: number;
  goalScore: number;
  total: number;
}

export interface MatchResult {
  userId: string;
  score: number;
  breakdown: ScoreBreakdown;
  explanation: string[];
}

const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
type SkillLevel = (typeof SKILL_LEVELS)[number];

// --- Subject Score (40 pts) ---
function calcSubjectScore(
  subjectsA: string[],
  subjectsB: string[],
  explanation: string[]
): number {
  const setA = new Set(subjectsA.map((s) => s.toLowerCase()));
  const setB = new Set(subjectsB.map((s) => s.toLowerCase()));
  const common = Array.from(setA).filter((s) => setB.has(s));

  if (common.length === 0) return 0;

  const union = new Set([...Array.from(setA), ...Array.from(setB)]);
  // Jaccard similarity scaled to 40
  const score = Math.round((common.length / union.size) * 40);

  explanation.push(
    `You both study ${common.map((s) => s.toUpperCase()).join(", ")} (${common.length} shared subject${common.length > 1 ? "s" : ""})`
  );

  return score;
}

// --- Availability Score (30 pts) ---
interface TimeSlot {
  day: string;
  startTime: string; // "HH:MM"
  endTime: string;
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function overlapMinutes(slotA: TimeSlot, slotB: TimeSlot): number {
  if (slotA.day !== slotB.day) return 0;
  const startA = timeToMinutes(slotA.startTime);
  const endA = timeToMinutes(slotA.endTime);
  const startB = timeToMinutes(slotB.startTime);
  const endB = timeToMinutes(slotB.endTime);
  const overlapStart = Math.max(startA, startB);
  const overlapEnd = Math.min(endA, endB);
  return Math.max(0, overlapEnd - overlapStart);
}

function calcAvailabilityScore(
  slotsA: TimeSlot[],
  slotsB: TimeSlot[],
  explanation: string[]
): number {
  let totalOverlap = 0;
  const overlappingSlots: string[] = [];

  for (const slotA of slotsA) {
    for (const slotB of slotsB) {
      const overlap = overlapMinutes(slotA, slotB);
      if (overlap >= 30) {
        // At least 30 min overlap counts
        totalOverlap += overlap;
        overlappingSlots.push(`${slotA.day} ${slotA.startTime}–${slotA.endTime}`);
      }
    }
  }

  if (totalOverlap === 0) return 0;

  // Cap at 4 hours of overlap for full score
  const score = Math.min(30, Math.round((totalOverlap / 240) * 30));

  if (overlappingSlots.length > 0) {
    const unique = Array.from(new Set(overlappingSlots)).slice(0, 2);
    explanation.push(`You're both free on ${unique.join(" and ")}`);
  }

  return score;
}

// --- Skill Score (20 pts) ---
function calcSkillScore(
  skillA: SkillLevel,
  skillB: SkillLevel,
  explanation: string[]
): number {
  const indexA = SKILL_LEVELS.indexOf(skillA);
  const indexB = SKILL_LEVELS.indexOf(skillB);
  const diff = Math.abs(indexA - indexB);

  if (diff === 0) {
    explanation.push(`You're both at ${skillA} level — great for peer learning`);
    return 20;
  } else if (diff === 1) {
    explanation.push(`Your skill levels are close (${skillA} & ${skillB})`);
    return 15;
  } else {
    // Advanced + Beginner = ideal mentorship
    const mentor = indexA > indexB ? skillA : skillB;
    const learner = indexA < indexB ? skillA : skillB;
    explanation.push(`${mentor} can mentor ${learner} — ideal study pair`);
    return 20;
  }
}

// --- Goal Score (10 pts) ---
function calcGoalScore(
  goalsA: string[],
  goalsB: string[],
  explanation: string[]
): number {
  const setA = new Set(goalsA);
  const setB = new Set(goalsB);
  const common = Array.from(setA).filter((g) => setB.has(g));

  if (common.length === 0) return 0;

  const score = Math.min(10, common.length * 5);
  const goalLabels: Record<string, string> = {
    exam_prep: "exam preparation",
    coding: "coding practice",
    revision: "revision",
    project: "project work",
    research: "research",
  };
  explanation.push(
    `Shared goals: ${common.map((g) => goalLabels[g] ?? g).join(", ")}`
  );

  return score;
}

// --- Main Scoring Function ---
export function calculateMatchScore(
  userA: IUserDocument,
  userB: IUserDocument
): { score: number; breakdown: ScoreBreakdown; explanation: string[] } {
  const explanation: string[] = [];

  const subjectScore = calcSubjectScore(userA.subjects, userB.subjects, explanation);
  const availabilityScore = calcAvailabilityScore(
    userA.availability,
    userB.availability,
    explanation
  );
  const skillScore = calcSkillScore(
    userA.skillLevel as SkillLevel,
    userB.skillLevel as SkillLevel,
    explanation
  );
  const goalScore = calcGoalScore(userA.goals, userB.goals, explanation);

  const total = subjectScore + availabilityScore + skillScore + goalScore;

  return {
    score: total,
    breakdown: { subjectScore, availabilityScore, skillScore, goalScore, total },
    explanation,
  };
}

// --- Find Top N Matches ---
export function findTopMatches(
  currentUser: IUserDocument,
  candidates: IUserDocument[],
  topN = 5
): MatchResult[] {
  const results: MatchResult[] = candidates
    .filter((c) => c._id.toString() !== currentUser._id.toString())
    .map((candidate) => {
      const { score, breakdown, explanation } = calculateMatchScore(currentUser, candidate);
      return {
        userId: candidate._id.toString(),
        score,
        breakdown,
        explanation,
      };
    })
    .filter((r) => r.score > 0) // Only return meaningful matches
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);

  return results;
}
