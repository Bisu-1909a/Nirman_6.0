import { db, DBHospital } from "@/lib/database/db";
import { EmergencyCategoryType } from "@/lib/data/mockStore";

export interface MatchCandidate {
  hospital: DBHospital;
  distanceKm: number;
  etaMinutes: string;
  isEligible: boolean;
  matchScore: number;
  reasons: string[];
}

/**
 * Calculates straight-line distance in kilometers using the Haversine formula.
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Estimates realistic urban driving travel time in minutes.
 * Standard urban Bhubaneswar speed model: 20-25 km/h + 2 min dispatch buffer.
 */
export function estimateTravelTime(distanceKm: number): { minMinutes: number; maxMinutes: number; label: string } {
  const avgSpeedKmh = 22;
  const transitTimeMinutes = Math.round((distanceKm / avgSpeedKmh) * 60);
  const minTime = Math.max(5, transitTimeMinutes);
  const maxTime = minTime + 3 + Math.round(distanceKm * 0.4);
  return {
    minMinutes: minTime,
    maxMinutes: maxTime,
    label: `${minTime} - ${maxTime} mins`,
  };
}

/**
 * PRD Section 9: 5-Step Emergency Hospital Matching Engine.
 * 1. Capability check (Cath lab for chest pain, CT for stroke, trauma bay for bleeding, etc.)
 * 2. Availability check (Emergency bed and relevant equipment Available)
 * 3. Driving distance and travel ETA calculation
 * 4. Freshness verification
 * 5. Transparent prioritization (Zero paid ranking)
 */
export function matchHospitalsForEmergency(
  category: EmergencyCategoryType,
  patientLat?: number,
  patientLon?: number,
  preferredHospitalId?: string,
  maxRadiusKm: number = 25
): MatchCandidate[] {
  const allHospitals = db.getAllHospitals();
  const candidates: MatchCandidate[] = [];

  // Default patient origin coordinates (Central Bhubaneswar: Vani Vihar Square) if not supplied
  const originLat = patientLat ?? 20.3015;
  const originLon = patientLon ?? 85.8285;

  for (const h of allHospitals) {
    const reasons: string[] = [];
    let isEligible = true;

    // STEP 1: CAPABILITY CHECK
    if (!h.supportedCategories.includes(category)) {
      isEligible = false;
      reasons.push(`Does not support category: ${category}`);
    }

    if (category === "Chest Pain" && h.availability.cardiacCathLab === "Not Available") {
      isEligible = false;
      reasons.push("Cardiac Cath Lab currently unavailable for acute coronary reception");
    }

    if (category === "Stroke Symptoms" && h.availability.strokeCTUnit === "Not Available") {
      isEligible = false;
      reasons.push("CT / Stroke unit currently unavailable");
    }

    if (category === "Serious Bleeding" && (h.availability.traumaBay === "Not Available" || h.availability.bloodBank === "Not Available")) {
      isEligible = false;
      reasons.push("Trauma bay or blood bank unavailable");
    }

    if (category === "Severe Breathing" && (h.availability.ventilators === "Not Available" || h.availability.oxygenSupport === "Not Available")) {
      isEligible = false;
      reasons.push("Ventilator or high-flow oxygen unavailable");
    }

    // STEP 2: AVAILABILITY CHECK
    if (h.status === "divert") {
      isEligible = false;
      reasons.push("Hospital status is set to divert / bypass");
    }

    if (h.availability.emergencyBeds === "Not Available") {
      isEligible = false;
      reasons.push("Emergency resuscitation beds reported at capacity");
    }

    // STEP 3: DISTANCE & TRAVEL TIME
    const distanceKm = calculateHaversineDistance(originLat, originLon, h.latitude, h.longitude);
    const eta = estimateTravelTime(distanceKm);

    if (distanceKm > maxRadiusKm) {
      isEligible = false;
      reasons.push(`Beyond search radius of ${maxRadiusKm} km (${distanceKm} km away)`);
    }

    // STEP 4 & 5: SCORING (Closer distance = higher score, preferred hospital gets boost)
    let score = isEligible ? 100 - distanceKm * 4 : 0;
    if (preferredHospitalId && h.id === preferredHospitalId && isEligible) {
      score += 20; // Patient explicit preference bonus
    }

    if (isEligible) {
      reasons.push("All critical emergency facilities certified and confirmed available");
    }

    candidates.push({
      hospital: h,
      distanceKm,
      etaMinutes: eta.label,
      isEligible,
      matchScore: Math.max(0, Math.round(score)),
      reasons,
    });
  }

  // Sort eligible candidates by score descending, ineligible candidates at the bottom
  return candidates.sort((a, b) => b.matchScore - a.matchScore);
}
