import { db, DBEmergencyRequest } from "@/lib/database/db";
import { EmergencyRequestInput, validateEmergencyRequest } from "@/lib/validation/requestValidation";
import { generatePatientAccessToken, hashAccessToken, verifyAccessToken, generateRequestId, maskPhoneNumber } from "@/lib/auth/tokens";
import { matchHospitalsForEmergency } from "@/lib/services/matchingService";
import { createHospitalOffers } from "@/lib/services/offerService";
import { recordAuditEvent } from "@/lib/audit/auditLogger";

export interface CreateRequestResult {
  success: boolean;
  requestId?: string;
  accessToken?: string; // High-entropy secret returned ONLY ONCE at creation
  status?: string;
  statusText?: string;
  matchedHospitalsCount?: number;
  initialEtaMinutes?: string;
  errors?: Record<string, string>;
}

export interface PatientRequestStatusView {
  id: string;
  category: string;
  customDescription?: string;
  patientLocationName: string;
  status: string;
  statusText: string;
  createdAt: string;
  etaMinutes: string;
  confirmedHospital?: {
    id: string;
    name: string;
    shortName: string;
    address: string;
    landmark: string;
    emergencyPhone: string;
    distanceKm: number;
    etaMinutes: string;
  };
  preparationUpdates: {
    id: string;
    title: string;
    description: string;
    status: "Completed" | "In Progress" | "Pending";
    time: string;
  }[];
  canCancel: boolean;
}

/**
 * Creates an emergency pre-arrival request.
 */
export async function createEmergencyRequest(
  rawInput: any,
  clientIpHash?: string
): Promise<CreateRequestResult> {
  // 1. Validation
  const validation = validateEmergencyRequest(rawInput);
  if (!validation.isValid || !validation.data) {
    return {
      success: false,
      errors: validation.errors,
    };
  }

  const data: EmergencyRequestInput = validation.data;

  // 2. Cryptographic Access Token Generation
  const rawAccessToken = generatePatientAccessToken();
  const tokenHash = hashAccessToken(rawAccessToken);
  const requestId = generateRequestId();

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 45 * 60 * 1000).toISOString(); // 45 mins session expiry

  // 3. Hospital Matching Engine
  const matches = matchHospitalsForEmergency(
    data.category,
    data.patientLatitude,
    data.patientLongitude,
    data.hospitalPreferenceId
  );

  const eligibleMatches = matches.filter((m) => m.isEligible);
  const initialEta = eligibleMatches[0]?.etaMinutes || "10 - 15 mins";

  const requestStatus = eligibleMatches.length > 0 ? "offers_dispatched" : "no_hospital_available";

  const newRequest: DBEmergencyRequest = {
    id: requestId,
    accessTokenHash: tokenHash,
    category: data.category,
    customDescription: data.customDescription,
    patientContactPhone: data.patientContactPhone,
    patientLocationName: data.patientLocationName,
    patientLatitude: data.patientLatitude,
    patientLongitude: data.patientLongitude,
    status: requestStatus,
    expiresAt,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  db.saveRequest(newRequest);

  // 4. Dispatch Offers if eligible hospitals exist
  if (eligibleMatches.length > 0) {
    const distanceMap = new Map(
      eligibleMatches.map((m) => [m.hospital.id, { distanceKm: m.distanceKm, etaMinutes: m.etaMinutes }])
    );
    await createHospitalOffers(
      requestId,
      eligibleMatches.map((m) => m.hospital.id),
      distanceMap
    );
  }

  // 5. Audit Logging
  recordAuditEvent({
    eventType: "REQUEST_CREATED",
    actorType: "patient",
    requestId,
    outcome: "success",
    ipHash: clientIpHash,
    details: {
      category: data.category,
      hasDescription: !!data.customDescription,
      hasPhone: !!data.patientContactPhone,
      location: data.patientLocationName,
      eligibleCount: eligibleMatches.length,
    },
  });

  return {
    success: true,
    requestId,
    accessToken: rawAccessToken, // Transmitted securely to client ONLY ONCE
    status: requestStatus,
    statusText:
      requestStatus === "offers_dispatched"
        ? "Emergency alert dispatched to nearby emergency departments"
        : "No matching emergency hospitals currently available in the area",
    matchedHospitalsCount: eligibleMatches.length,
    initialEtaMinutes: initialEta,
  };
}

/**
 * Retrieves safe patient status view with token verification.
 */
export function getPatientRequestStatus(
  requestId: string,
  providedToken: string
): { success: boolean; status?: PatientRequestStatusView; error?: string; statusCode: number } {
  const request = db.getRequestById(requestId);
  if (!request) {
    return { success: false, error: "Emergency request not found.", statusCode: 404 };
  }

  // Token Verification
  const isAuthorized = verifyAccessToken(providedToken, request.accessTokenHash);
  if (!isAuthorized) {
    recordAuditEvent({
      eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
      actorType: "patient",
      requestId,
      outcome: "rejected",
      details: { reason: "Invalid or missing access token" },
    });
    return {
      success: false,
      error: "Access denied. Valid request authorization token required.",
      statusCode: 401,
    };
  }

  // Confirmed hospital information (if accepted)
  let confirmedHospitalInfo: PatientRequestStatusView["confirmedHospital"] = undefined;
  if (request.status === "confirmed" && request.confirmedHospitalId) {
    const hospital = db.getHospitalById(request.confirmedHospitalId);
    if (hospital) {
      confirmedHospitalInfo = {
        id: hospital.id,
        name: hospital.name,
        shortName: hospital.shortName,
        address: hospital.address,
        landmark: hospital.landmark,
        emergencyPhone: hospital.emergencyPhone,
        distanceKm: hospital.distanceKm,
        etaMinutes: hospital.etaMinutes,
      };
    }
  }

  // Preparation task updates for patient
  const tasks = db.getTasksByRequestId(requestId);
  const preparationUpdates = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    status: (t.status === "completed"
      ? "Completed"
      : t.status === "claimed"
      ? "In Progress"
      : "Pending") as "Completed" | "In Progress" | "Pending",
    time: t.claimedAt ? "Mobilizing" : "Standby",
  }));

  // Status text mapping
  let statusText = "Dispatching emergency pre-arrival alert...";
  if (request.status === "confirmed") {
    statusText = "Hospital Confirmed Arrival • Emergency Bay & Doctors Mobilizing";
  } else if (request.status === "cancelled") {
    statusText = "Request Cancelled by Patient";
  } else if (request.status === "expired") {
    statusText = "Request Window Expired";
  } else if (request.status === "no_hospital_available") {
    statusText = "No participating hospitals could accept at this time";
  }

  const canCancel = request.status === "offers_dispatched" || request.status === "matching" || request.status === "confirmed";

  return {
    success: true,
    statusCode: 200,
    status: {
      id: request.id,
      category: request.category,
      customDescription: request.customDescription,
      patientLocationName: request.patientLocationName,
      status: request.status,
      statusText,
      createdAt: request.createdAt,
      etaMinutes: confirmedHospitalInfo?.etaMinutes || "10 - 15 mins",
      confirmedHospital: confirmedHospitalInfo,
      preparationUpdates:
        preparationUpdates.length > 0
          ? preparationUpdates
          : [
              {
                id: "init-1",
                title: "Emergency pre-arrival alert transmitted to hospital screen",
                description: "Receiving trauma centre alerted",
                status: "Completed",
                time: "Just now",
              },
            ],
      canCancel,
    },
  };
}

/**
 * Patient Cancels an Emergency Request.
 */
export async function cancelEmergencyRequest(
  requestId: string,
  providedToken: string,
  reason: string = "Patient decision / alternative transport arranged"
): Promise<{ success: boolean; message: string; statusCode: number }> {
  return await db.withLock(async () => {
    const request = db.getRequestById(requestId);
    if (!request) {
      return { success: false, message: "Request not found.", statusCode: 404 };
    }

    const isAuthorized = verifyAccessToken(providedToken, request.accessTokenHash);
    if (!isAuthorized) {
      return { success: false, message: "Unauthorized cancellation attempt.", statusCode: 401 };
    }

    if (request.status === "cancelled") {
      return { success: true, message: "Request was already cancelled.", statusCode: 200 };
    }

    request.status = "cancelled";
    request.cancelledAt = new Date().toISOString();
    request.cancelledBy = "patient";
    request.cancellationReason = reason;
    db.saveRequest(request);

    // Cancel pending offers
    const offers = db.getOffersByRequestId(requestId);
    for (const offer of offers) {
      if (offer.status === "pending") {
        offer.status = "declined";
        offer.declineReason = "Cancelled by patient";
        db.saveOffer(offer);
      }
    }

    recordAuditEvent({
      eventType: "REQUEST_CANCELLED",
      actorType: "patient",
      requestId,
      outcome: "success",
      details: { reason },
    });

    return {
      success: true,
      message: "Emergency pre-arrival request successfully cancelled.",
      statusCode: 200,
    };
  });
}
