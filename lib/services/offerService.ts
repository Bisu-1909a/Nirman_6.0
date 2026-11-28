import { db, DBHospitalOffer, DBPreparationTask } from "@/lib/database/db";
import { recordAuditEvent } from "@/lib/audit/auditLogger";
import { maskPhoneNumber } from "@/lib/auth/tokens";

export interface OfferAcceptanceResult {
  success: boolean;
  code: "CONFIRMED" | "OFFER_NOT_FOUND" | "OFFER_ALREADY_RESOLVED" | "OFFER_EXPIRED" | "ACCEPTED_ELSEWHERE" | "REQUEST_CANCELLED" | "SYSTEM_ERROR";
  message: string;
  requestId?: string;
  hospitalId?: string;
  confirmedAt?: string;
  unmaskedPatientPhone?: string;
}

/**
 * Creates hospital offers for eligible candidate hospitals.
 * Offer expires in 120 seconds if no hospital responds.
 */
export async function createHospitalOffers(
  requestId: string,
  eligibleHospitalIds: string[],
  distanceMap: Map<string, { distanceKm: number; etaMinutes: string }>
): Promise<DBHospitalOffer[]> {
  const offers: DBHospitalOffer[] = [];
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 120 * 1000).toISOString();

  for (const hospitalId of eligibleHospitalIds) {
    const travel = distanceMap.get(hospitalId) || { distanceKm: 5, etaMinutes: "10-15 mins" };
    const offer: DBHospitalOffer = {
      id: `off-${requestId.toLowerCase()}-${hospitalId}`,
      requestId,
      hospitalId,
      status: "pending",
      travelDistanceKm: travel.distanceKm,
      etaMinutes: travel.etaMinutes,
      expiresAt,
      createdAt: now.toISOString(),
    };

    db.saveOffer(offer);
    offers.push(offer);

    recordAuditEvent({
      eventType: "OFFERS_DISPATCHED",
      actorType: "system",
      requestId,
      hospitalId,
      outcome: "success",
      details: { offerId: offer.id, eta: travel.etaMinutes },
    });
  }

  return offers;
}

/**
 * ATOMIC FIRST-VALID-ACCEPTANCE (Requirement #8).
 * Guarantees that even under simultaneous concurrent hospital acceptances,
 * exactly ONE hospital is confirmed.
 */
export async function acceptOfferAtomically(
  offerId: string,
  hospitalId: string,
  staffId: string = "staff-emergency"
): Promise<OfferAcceptanceResult> {
  return await db.withLock(async () => {
    // 1. Fetch offer
    const offer = db.getOfferById(offerId);
    if (!offer || offer.hospitalId !== hospitalId) {
      return {
        success: false,
        code: "OFFER_NOT_FOUND",
        message: "Emergency offer not found for this hospital.",
      };
    }

    if (offer.status !== "pending") {
      return {
        success: false,
        code: "OFFER_ALREADY_RESOLVED",
        message: `Offer is no longer pending. Current status: ${offer.status}.`,
      };
    }

    // Check expiry
    if (new Date(offer.expiresAt).getTime() < Date.now()) {
      offer.status = "expired";
      db.saveOffer(offer);
      return {
        success: false,
        code: "OFFER_EXPIRED",
        message: "This emergency offer has expired.",
      };
    }

    // 2. Fetch and inspect Emergency Request state
    const request = db.getRequestById(offer.requestId);
    if (!request) {
      return {
        success: false,
        code: "SYSTEM_ERROR",
        message: "Associated emergency request not found.",
      };
    }

    if (request.status === "confirmed") {
      // Race condition lost: Another hospital accepted milliseconds prior
      offer.status = "accepted_elsewhere";
      offer.responseAt = new Date().toISOString();
      db.saveOffer(offer);

      recordAuditEvent({
        eventType: "OFFER_ACCEPTED",
        actorType: "hospital_staff",
        actorId: staffId,
        requestId: request.id,
        hospitalId,
        outcome: "rejected",
        details: { reason: "Race condition: Accepted by another hospital" },
      });

      return {
        success: false,
        code: "ACCEPTED_ELSEWHERE",
        message: "Another nearby hospital has already confirmed this emergency alert.",
      };
    }

    if (request.status === "cancelled") {
      offer.status = "declined";
      offer.declineReason = "Cancelled by patient";
      offer.responseAt = new Date().toISOString();
      db.saveOffer(offer);

      return {
        success: false,
        code: "REQUEST_CANCELLED",
        message: "The patient has cancelled this emergency request.",
      };
    }

    // 3. Atomically Confirm: First Hospital Acceptance Wins!
    const confirmedAt = new Date().toISOString();
    request.status = "confirmed";
    request.confirmedHospitalId = hospitalId;
    request.confirmedAt = confirmedAt;
    db.saveRequest(request);

    // 4. Mark this offer as accepted
    offer.status = "accepted";
    offer.responseAt = confirmedAt;
    db.saveOffer(offer);

    // 5. Mark all competing offers for this request as accepted_elsewhere
    const allRequestOffers = db.getOffersByRequestId(request.id);
    for (const otherOffer of allRequestOffers) {
      if (otherOffer.id !== offer.id && otherOffer.status === "pending") {
        otherOffer.status = "accepted_elsewhere";
        otherOffer.responseAt = confirmedAt;
        db.saveOffer(otherOffer);
      }
    }

    // 6. Generate Preparation Tasks for the Confirmed Hospital
    seedPreparationTasks(request.id, hospitalId, request.category);

    // 7. Audit log
    recordAuditEvent({
      eventType: "HOSPITAL_CONFIRMED",
      actorType: "hospital_staff",
      actorId: staffId,
      requestId: request.id,
      hospitalId,
      outcome: "success",
      details: { offerId: offer.id, confirmedAt },
    });

    return {
      success: true,
      code: "CONFIRMED",
      message: "Hospital arrival confirmed. Resuscitation bay and emergency team mobilizing.",
      requestId: request.id,
      hospitalId,
      confirmedAt,
      // Patient phone number is safely unmasked ONLY for the confirmed hospital!
      unmaskedPatientPhone: request.patientContactPhone || undefined,
    };
  });
}

/**
 * Hospital Declines an Offer.
 */
export async function declineOffer(
  offerId: string,
  hospitalId: string,
  reason: string = "Bed/equipment capacity temporarily constrained",
  staffId: string = "staff-emergency"
): Promise<{ success: boolean; message: string }> {
  return await db.withLock(async () => {
    const offer = db.getOfferById(offerId);
    if (!offer || offer.hospitalId !== hospitalId) {
      return { success: false, message: "Offer not found." };
    }

    if (offer.status !== "pending") {
      return { success: false, message: `Offer already resolved (${offer.status}).` };
    }

    offer.status = "declined";
    offer.declineReason = reason;
    offer.responseAt = new Date().toISOString();
    db.saveOffer(offer);

    recordAuditEvent({
      eventType: "OFFER_DECLINED",
      actorType: "hospital_staff",
      actorId: staffId,
      requestId: offer.requestId,
      hospitalId,
      outcome: "success",
      details: { reason },
    });

    return { success: true, message: "Offer declined." };
  });
}

/**
 * Retrieves offers for an authorized hospital, masking patient phone before confirmation.
 */
export function getOffersForHospital(hospitalId: string) {
  const hospitalOffers = db.getOffersByHospitalId(hospitalId);
  return hospitalOffers.map((o) => {
    const req = db.getRequestById(o.requestId);
    const isConfirmedForThisHospital = req?.status === "confirmed" && req.confirmedHospitalId === hospitalId;

    return {
      ...o,
      request: req
        ? {
            id: req.id,
            category: req.category,
            customDescription: req.customDescription,
            patientLocationName: req.patientLocationName,
            status: req.status,
            createdAt: req.createdAt,
            // Privacy rule: Only the confirmed hospital sees the real patient contact!
            patientContactPhone: isConfirmedForThisHospital
              ? req.patientContactPhone
              : maskPhoneNumber(req.patientContactPhone),
          }
        : null,
    };
  });
}

function seedPreparationTasks(requestId: string, hospitalId: string, category: string) {
  const now = Date.now();
  const baseTasks = [
    { title: "Mobilize Emergency Receiving Team", desc: "Alert on-duty emergency physician and resus nurse", role: "emergency_physician", mins: 2 },
    { title: "Allocate Resuscitation Bay", desc: "Prepare clean bay and monitoring equipment", role: "triage_nurse", mins: 3 },
    { title: "Clear Ambulance Ramp & Elevator", desc: "Keep receiving ramp and gurney clear", role: "paramedic", mins: 4 },
  ];

  if (category === "Chest Pain") {
    baseTasks.push({ title: "Standby 12-Lead ECG & Cath Lab", desc: "Interventional cardiology on acute standby", role: "emergency_physician", mins: 5 });
  } else if (category === "Stroke Symptoms") {
    baseTasks.push({ title: "Pre-Clear CT Scanner & Stroke Kit", desc: "Non-contrast brain CT queue on immediate hold", role: "emergency_physician", mins: 5 });
  } else if (category === "Serious Bleeding") {
    baseTasks.push({ title: "Rapid Infuser & O-Negative Blood", desc: "Blood warmer and uncrossmatched RBC units ready", role: "triage_nurse", mins: 4 });
  } else if (category === "Severe Breathing") {
    baseTasks.push({ title: "Ventilator & High-Flow Oxygen", desc: "Video laryngoscope, suction, and BVM at bedside", role: "triage_nurse", mins: 3 });
  }

  for (let i = 0; i < baseTasks.length; i++) {
    const t = baseTasks[i];
    const task: DBPreparationTask = {
      id: `task-${requestId.toLowerCase()}-${i + 1}`,
      requestId,
      hospitalId,
      title: t.title,
      description: t.desc,
      category,
      roleRequired: t.role,
      status: "pending",
      deadlineAt: new Date(now + t.mins * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    db.saveTask(task);
  }
}
