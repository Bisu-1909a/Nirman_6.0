import { db, DBEmergencyRequest, AllocatedStaffMember } from "@/lib/database/db";
import { EmergencyRequestInput, validateEmergencyRequest } from "@/lib/validation/requestValidation";
import { generatePatientAccessToken, hashAccessToken, verifyAccessToken, generateRequestId, maskPhoneNumber } from "@/lib/auth/tokens";
import { matchHospitalsForEmergency } from "@/lib/services/matchingService";
import { createHospitalOffers, acceptOfferAtomically } from "@/lib/services/offerService";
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
  chronicConditions?: string[];
  patientLocationName: string;
  status: string;
  statusText: string;
  createdAt: string;
  etaMinutes: string;
  acceptingHospitals: {
    id: string;
    name: string;
    shortName: string;
    address: string;
    district: string;
    landmark: string;
    distanceKm: number;
    etaMinutes: string;
    emergencyPhone: string;
    level: string;
    availability: any;
    prototypeData?: any;
    isReadyToAccept: boolean;
  }[];
  confirmedHospital?: {
    id: string;
    name: string;
    shortName: string;
    address: string;
    landmark: string;
    emergencyPhone: string;
    distanceKm: number;
    etaMinutes: string;
    googleMapsEmbedUrl: string;
    availability: any;
    prototypeData?: any;
  };
  allocatedStaff?: {
    role: string;
    name: string;
    specialization: string;
    dutyStatus: string;
  }[];
  chronicPrecautionNotes?: string[];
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
 * Returns customized medical staff team for a confirmed hospital.
 */
function getMedicalStaffForHospital(hospitalId: string, category: string): AllocatedStaffMember[] {
  const hosp = db.getHospitalById(hospitalId);
  if (hosp?.prototypeData) {
    return [
      {
        role: "Lead Emergency Physician",
        name: hosp.prototypeData.assignedDoctorName,
        specialization: hosp.prototypeData.assignedDoctorRole,
        dutyStatus: "At Bay Entrance",
      },
      {
        role: "Triage Resuscitation Nurse",
        name: hosp.prototypeData.assignedNurseName,
        specialization: "Advanced Cardiac & Trauma Life Support (ACLS)",
        dutyStatus: "Assigned & Standby",
      },
      {
        role: "Critical Care Specialist",
        name: hosp.prototypeData.specialistName,
        specialization: `Acute ${category} Intervention & Staging`,
        dutyStatus: "Reviewing Pre-Arrival Notes",
      },
    ];
  }

  if (hospitalId === "hosp-aiims-bbsr") {
    return [
      {
        role: "Lead Emergency Physician",
        name: "Dr. Arvind S. Mohapatra, MD (Emergency Medicine)",
        specialization: `Apex Trauma Centre • Acute ${category} Specialist`,
        dutyStatus: "At Bay Entrance",
      },
      {
        role: "Triage Resuscitation Nurse",
        name: "Sister Priyadarshini Jena, B.Sc (Critical Care)",
        specialization: "Advanced Cardiac Life Support (ACLS) & Rapid IV Infusion",
        dutyStatus: "Assigned & Standby",
      },
      {
        role: "Critical Care Specialist",
        name: "Dr. K. N. Tripathy, DM (Interventional Emergency)",
        specialization: "Cath Lab / Resuscitation Bay Lead",
        dutyStatus: "Reviewing Pre-Arrival Notes",
      },
    ];
  } else if (hospitalId === "hosp-kims-bbsr") {
    return [
      {
        role: "Lead Emergency Physician",
        name: "Dr. Rajesh K. Das, MD (Emergency & Trauma)",
        specialization: `KIMS Emergency Dept • Head of Triage`,
        dutyStatus: "At Bay Entrance",
      },
      {
        role: "Triage Resuscitation Nurse",
        name: "Nurse Subhashree Nayak, RN (Emergency Dept)",
        specialization: "Airway & Acute Emergency Resuscitation",
        dutyStatus: "Assigned & Standby",
      },
      {
        role: "Critical Care Specialist",
        name: "Dr. Ananya Mishra, DNB (Critical Care)",
        specialization: "ICU & Code Protocol Coordinator",
        dutyStatus: "Reviewing Pre-Arrival Notes",
      },
    ];
  } else if (hospitalId === "hosp-sum-medicare") {
    return [
      {
        role: "Lead Emergency Physician",
        name: "Dr. Bikram K. Sahoo, MD (Emergency Medicine)",
        specialization: `SUM Ultimate Trauma Unit Lead`,
        dutyStatus: "At Bay Entrance",
      },
      {
        role: "Triage Resuscitation Nurse",
        name: "Nurse Deepak R. Rout, B.Sc (Emergency Care)",
        specialization: "Trauma Resuscitation & Vascular Access",
        dutyStatus: "Assigned & Standby",
      },
      {
        role: "Critical Care Specialist",
        name: "Dr. Smruti R. Samal, MD (Intensive Care)",
        specialization: "Emergency ICU & Mechanical Ventilation",
        dutyStatus: "Reviewing Pre-Arrival Notes",
      },
    ];
  } else {
    return [
      {
        role: "Lead Emergency Physician",
        name: "Dr. Debabrata Swain, MD, FICM",
        specialization: `Apollo Bhubaneswar Chief ER Consultant`,
        dutyStatus: "At Bay Entrance",
      },
      {
        role: "Triage Resuscitation Nurse",
        name: "Nurse Sunita Behera, RN",
        specialization: "Emergency Triage Team Lead & BLS/ACLS",
        dutyStatus: "Assigned & Standby",
      },
      {
        role: "Critical Care Specialist",
        name: "Dr. Tanmay K. Pattnaik, DM (Cardiology)",
        specialization: "Acute Coronary & Resuscitation Unit",
        dutyStatus: "Reviewing Pre-Arrival Notes",
      },
    ];
  }
}

/**
 * Derives clinical precaution notes tailored to the patient's chronic conditions.
 */
function deriveChronicPrecautionNotes(chronicConditions: string[]): string[] {
  if (!chronicConditions || chronicConditions.length === 0) {
    return ["No prior chronic conditions recorded. Standard emergency protocol active."];
  }

  const notes: string[] = [];
  for (const c of chronicConditions) {
    const lower = c.toLowerCase();
    if (lower.includes("diabetes") || lower.includes("sugar")) {
      notes.push("Diabetes protocol: Rapid Point-of-Care Bedside Blood Glucose (CBG) & IV Dextrose/Insulin standby alert.");
    } else if (lower.includes("hypertension") || lower.includes("bp") || lower.includes("pressure")) {
      notes.push("Hypertension protocol: Continuous Non-Invasive/Arterial BP monitoring line and IV antihypertensives on standby.");
    } else if (lower.includes("asthma") || lower.includes("copd") || lower.includes("lung") || lower.includes("respiratory")) {
      notes.push("Respiratory/Asthma protocol: Dual nebulization kit, bronchodilators, and High-Flow Oxygen circuit prepared.");
    } else if (lower.includes("heart") || lower.includes("cardiac") || lower.includes("cad") || lower.includes("stent")) {
      notes.push("Cardiac history alert: Stat 12-lead ECG bedside machine and antiplatelet/heparin protocol pre-cleared.");
    } else if (lower.includes("kidney") || lower.includes("renal") || lower.includes("dialysis")) {
      notes.push("Renal precaution: Potassium check stat and nephrotoxic medication hold active in ER.");
    } else if (lower.includes("blood") || lower.includes("bleeding") || lower.includes("anticoagulant") || lower.includes("warfarin")) {
      notes.push("Anticoagulant / Bleeding alert: Coagulation profile and reversal agents on standby.");
    } else {
      notes.push(`Pre-existing condition noted: ${c}. ER clinical team pre-briefed.`);
    }
  }
  return notes;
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

  // 3. Hospital Matching Engine within 15 km radius
  const matches = matchHospitalsForEmergency(
    data.category,
    data.patientLocationName,
    data.patientLatitude,
    data.patientLongitude,
    data.hospitalPreferenceId,
    15 // Strict 15 km radius as requested
  );

  const eligibleMatches = matches.filter((m) => m.isEligible);
  const initialEta = eligibleMatches[0]?.etaMinutes || "10 - 15 mins";

  const requestStatus = eligibleMatches.length > 0 ? "offers_dispatched" : "no_hospital_available";

  const newRequest: DBEmergencyRequest = {
    id: requestId,
    accessTokenHash: tokenHash,
    category: data.category,
    customDescription: data.customDescription,
    chronicConditions: data.chronicConditions,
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
      chronicCount: data.chronicConditions?.length || 0,
      eligibleCount: eligibleMatches.length,
    },
  });

  return {
    success: true,
    requestId,
    accessToken: rawAccessToken, // Transmitted securely to client ONLY ONCE
    status: newRequest.status,
    statusText:
      newRequest.status === "confirmed"
        ? "Emergency alert confirmed by selected receiving hospital"
        : newRequest.status === "offers_dispatched"
        ? "Emergency alert dispatched to nearby emergency departments within 15 km"
        : "No matching emergency hospitals currently available in this 15 km area",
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

  // Hospitals ready/accepting within 15 km for this patient's location
  const matches = matchHospitalsForEmergency(
    request.category,
    request.patientLocationName,
    request.patientLatitude,
    request.patientLongitude,
    request.confirmedHospitalId,
    15
  );

  const acceptingHospitals = matches
    .filter((m) => m.isEligible)
    .map((m) => ({
      id: m.hospital.id,
      name: m.hospital.name,
      shortName: m.hospital.shortName,
      address: m.hospital.address,
      district: m.hospital.district,
      landmark: m.hospital.landmark,
      distanceKm: m.distanceKm,
      etaMinutes: m.etaMinutes,
      emergencyPhone: m.hospital.emergencyPhone,
      level: m.hospital.level,
      availability: m.hospital.availability,
      prototypeData: m.hospital.prototypeData,
      isReadyToAccept: true,
    }));

  // Confirmed hospital information (if accepted or selected by patient)
  let confirmedHospitalInfo: PatientRequestStatusView["confirmedHospital"] = undefined;
  const activeConfirmedId = request.confirmedHospitalId || (acceptingHospitals.length > 0 ? acceptingHospitals[0].id : undefined);

  if (activeConfirmedId) {
    const hospital = db.getHospitalById(activeConfirmedId);
    if (hospital) {
      const match = matches.find((m) => m.hospital.id === hospital.id);
      confirmedHospitalInfo = {
        id: hospital.id,
        name: hospital.name,
        shortName: hospital.shortName,
        address: hospital.address,
        landmark: hospital.landmark,
        emergencyPhone: hospital.emergencyPhone,
        distanceKm: match?.distanceKm ?? hospital.distanceKm,
        etaMinutes: match?.etaMinutes ?? hospital.etaMinutes,
        googleMapsEmbedUrl: hospital.googleMapsEmbedUrl,
        availability: hospital.availability,
        prototypeData: hospital.prototypeData,
      };
    }
  }

  // Allocated Staff
  const allocatedStaff = request.allocatedStaff || (activeConfirmedId ? getMedicalStaffForHospital(activeConfirmedId, request.category) : undefined);

  // Chronic precautions
  const chronicPrecautionNotes = deriveChronicPrecautionNotes(request.chronicConditions || []);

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
    statusText = "No participating hospitals could accept at this time within 15 km";
  }

  const canCancel = request.status === "offers_dispatched" || request.status === "matching" || request.status === "confirmed";

  return {
    success: true,
    statusCode: 200,
    status: {
      id: request.id,
      category: request.category,
      customDescription: request.customDescription,
      chronicConditions: request.chronicConditions,
      patientLocationName: request.patientLocationName,
      status: request.status,
      statusText,
      createdAt: request.createdAt,
      etaMinutes: confirmedHospitalInfo?.etaMinutes || "10 - 15 mins",
      acceptingHospitals,
      confirmedHospital: confirmedHospitalInfo,
      allocatedStaff,
      chronicPrecautionNotes,
      preparationUpdates:
        preparationUpdates.length > 0
          ? preparationUpdates
          : [
              {
                id: "init-1",
                title: "Emergency pre-arrival alert transmitted to receiving hospital",
                description: "Trauma & resuscitation centre alerted",
                status: "Completed",
                time: "Just now",
              },
              {
                id: "init-2",
                title: "Assigned medical team reviewing category & chronic conditions",
                description: "Doctors & triage staff alerted",
                status: "In Progress",
                time: "Now",
              },
            ],
      canCancel,
    },
  };
}

/**
 * Patient Confirms Selection of one accepting hospital out of multiple candidates.
 */
export async function confirmHospitalSelectionByPatient(
  requestId: string,
  hospitalId: string,
  providedToken: string
): Promise<{ success: boolean; message: string; statusCode: number }> {
  return await db.withLock(async () => {
    const request = db.getRequestById(requestId);
    if (!request) {
      return { success: false, message: "Request not found.", statusCode: 404 };
    }

    const isAuthorized = verifyAccessToken(providedToken, request.accessTokenHash);
    if (!isAuthorized) {
      return { success: false, message: "Unauthorized request access.", statusCode: 401 };
    }

    const hospital = db.getHospitalById(hospitalId);
    if (!hospital) {
      return { success: false, message: "Hospital not found.", statusCode: 404 };
    }

    // Set hospital confirmation
    request.confirmedHospitalId = hospitalId;
    request.status = "confirmed";
    request.confirmedAt = new Date().toISOString();
    request.allocatedStaff = getMedicalStaffForHospital(hospitalId, request.category);
    db.saveRequest(request);

    // Update offers
    const offers = db.getOffersByRequestId(requestId);
    for (const offer of offers) {
      if (offer.hospitalId === hospitalId) {
        offer.status = "accepted";
        offer.responseAt = request.confirmedAt;
        db.saveOffer(offer);
      } else if (offer.status === "pending") {
        offer.status = "accepted_elsewhere";
        offer.responseAt = request.confirmedAt;
        db.saveOffer(offer);
      }
    }

    recordAuditEvent({
      eventType: "HOSPITAL_CONFIRMED",
      actorType: "patient",
      requestId,
      hospitalId,
      outcome: "success",
      details: { selectionMethod: "Patient one-tap selection from accepting hospitals" },
    });

    return {
      success: true,
      message: `Confirmed arrival destination: ${hospital.name}. Emergency team and bay mobilized.`,
      statusCode: 200,
    };
  });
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
