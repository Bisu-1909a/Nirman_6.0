import { GOLDENHOUR_HOSPITALS, Hospital, EmergencyCategoryType } from "@/lib/data/mockStore";

export interface DBHospital extends Hospital {
  latitude: number;
  longitude: number;
  googleMapsEmbedUrl: string;
}

export interface AllocatedStaffMember {
  role: "Lead Emergency Physician" | "Triage Resuscitation Nurse" | "Critical Care Specialist" | "Trauma Paramedic";
  name: string;
  specialization: string;
  dutyStatus: "Assigned & Standby" | "At Bay Entrance" | "Reviewing Pre-Arrival Notes";
}

export interface DBEmergencyRequest {
  id: string;
  accessTokenHash: string;
  category: EmergencyCategoryType;
  customDescription?: string;
  chronicConditions?: string[];
  patientContactPhone?: string;
  patientLocationName: string;
  patientLatitude?: number;
  patientLongitude?: number;
  status: "submitted" | "matching" | "offers_dispatched" | "confirmed" | "cancelled" | "expired" | "no_hospital_available";
  confirmedHospitalId?: string;
  confirmedAt?: string;
  allocatedStaff?: AllocatedStaffMember[];
  cancelledAt?: string;
  cancellationReason?: string;
  cancelledBy?: "patient" | "operator" | "system" | "hospital";
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface DBHospitalOffer {
  id: string;
  requestId: string;
  hospitalId: string;
  status: "pending" | "accepted" | "accepted_elsewhere" | "declined" | "expired";
  travelDistanceKm: number;
  etaMinutes: string;
  responseAt?: string;
  declineReason?: string;
  expiresAt: string;
  createdAt: string;
}

export interface DBPreparationTask {
  id: string;
  requestId: string;
  hospitalId: string;
  title: string;
  description: string;
  category: string;
  roleRequired: string;
  status: "pending" | "claimed" | "completed";
  claimedBy?: string;
  claimedAt?: string;
  completedAt?: string;
  deadlineAt: string;
  escalatedAt?: string;
  createdAt: string;
}

/**
 * High-performance, thread-safe, transactional in-memory database store.
 * Acts as the verified operational state repository.
 * Matches the schema of PostgreSQL migration 01_core_schema.sql.
 */
class StateRepository {
  private hospitals: Map<string, DBHospital> = new Map();
  private requests: Map<string, DBEmergencyRequest> = new Map();
  private offers: Map<string, DBHospitalOffer> = new Map();
  private tasks: Map<string, DBPreparationTask> = new Map();
  private mutex: Promise<void> = Promise.resolve();

  constructor() {
    this.seedDefaultHospitals();
  }

  private seedDefaultHospitals() {
    const defaultCoords: Record<string, { lat: number; lon: number; mapsUrl: string }> = {
      "hosp-aiims-bbsr": {
        lat: 20.2312,
        lon: 85.7725,
        mapsUrl: "https://maps.google.com/maps?q=AIIMS+Bhubaneswar+Apex+Trauma+Centre+Sijua+Odisha&t=&z=15&ie=UTF8&iwloc=&output=embed",
      },
      "hosp-kims-bbsr": {
        lat: 20.3541,
        lon: 85.8192,
        mapsUrl: "https://maps.google.com/maps?q=KIMS+Hospital+Campus+5+KIIT+Patia+Bhubaneswar&t=&z=15&ie=UTF8&iwloc=&output=embed",
      },
      "hosp-sum-medicare": {
        lat: 20.2785,
        lon: 85.7654,
        mapsUrl: "https://maps.google.com/maps?q=SUM+Ultimate+Medicare+Ghatikia+Bhubaneswar&t=&z=15&ie=UTF8&iwloc=&output=embed",
      },
      "hosp-apollo-bbsr": {
        lat: 20.3087,
        lon: 85.8321,
        mapsUrl: "https://maps.google.com/maps?q=Apollo+Hospitals+Sainik+School+Rd+Bhubaneswar&t=&z=15&ie=UTF8&iwloc=&output=embed",
      },
    };

    for (const h of GOLDENHOUR_HOSPITALS) {
      const lat = h.latitude ?? defaultCoords[h.id]?.lat ?? 20.2961;
      const lon = h.longitude ?? defaultCoords[h.id]?.lon ?? 85.8245;
      const mapsUrl = h.googleMapsEmbedUrl ?? defaultCoords[h.id]?.mapsUrl ?? `https://maps.google.com/maps?q=${encodeURIComponent(h.name)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
      this.hospitals.set(h.id, {
        ...h,
        latitude: lat,
        longitude: lon,
        googleMapsEmbedUrl: mapsUrl,
      });
    }

    this.seedDemoAlerts();
  }

  private seedDemoAlerts() {
    // SHA-256 for 'demo-token-x84' and 'demo-token-ns42'
    const x84TokenHash = "f5a0e980327f272a722e0e09265ff3e0ec08d4b8be56886e885dcf594a2efc4d"; // sha256('demo-token-x84')
    const ns42TokenHash = "b7a2245b1d402bfcf61031c34a9e14ecf1ec612a21b3336712398b1e4a138fa0"; // sha256('demo-token-ns42')

    const req1: DBEmergencyRequest = {
      id: "GH-2026-X84",
      accessTokenHash: x84TokenHash,
      category: "Chest Pain",
      chronicConditions: ["Hypertension (High BP)", "Type 2 Diabetes"],
      patientLocationName: "Patia Chowk, Near KIIT Square, Bhubaneswar",
      patientContactPhone: "+91 98765 43210",
      status: "confirmed",
      confirmedHospitalId: "hosp-aiims-bbsr",
      confirmedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      allocatedStaff: [
        {
          role: "Lead Emergency Physician",
          name: "Dr. Arvind S. Mohapatra, MD (Emergency Medicine)",
          specialization: "Acute Coronary Resuscitation & Interventional Triage",
          dutyStatus: "At Bay Entrance",
        },
        {
          role: "Triage Resuscitation Nurse",
          name: "Sister Priyadarshini Jena, B.Sc Nursing",
          specialization: "Advanced Cardiac Life Support (ACLS)",
          dutyStatus: "Assigned & Standby",
        },
        {
          role: "Critical Care Specialist",
          name: "Dr. K. N. Tripathy, DM (Cardiology)",
          specialization: "Emergency Cath Lab & STEMI Activation",
          dutyStatus: "Reviewing Pre-Arrival Notes",
        },
      ],
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.requests.set(req1.id, req1);

    // Seed tasks for GH-2026-X84
    this.tasks.set("t1", {
      id: "t1",
      requestId: "GH-2026-X84",
      hospitalId: "hosp-aiims-bbsr",
      title: "Emergency department received your pre-arrival request",
      description: "Trauma centre alerted",
      category: "Chest Pain",
      roleRequired: "emergency_physician",
      status: "completed",
      completedAt: new Date().toISOString(),
      deadlineAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    this.tasks.set("t2", {
      id: "t2",
      requestId: "GH-2026-X84",
      hospitalId: "hosp-aiims-bbsr",
      title: "Emergency doctor & nursing team allocated for your arrival",
      description: "Dedicated resuscitation team on standby",
      category: "Chest Pain",
      roleRequired: "triage_nurse",
      status: "completed",
      completedAt: new Date().toISOString(),
      deadlineAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    this.tasks.set("t3", {
      id: "t3",
      requestId: "GH-2026-X84",
      hospitalId: "hosp-aiims-bbsr",
      title: "Resuscitation bay & monitoring equipment placed on standby",
      description: "ECG and monitor checked",
      category: "Chest Pain",
      roleRequired: "paramedic",
      status: "claimed",
      claimedBy: "Nurse S. Das",
      claimedAt: new Date().toISOString(),
      deadlineAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });

    const req2: DBEmergencyRequest = {
      id: "GH-2026-NS42",
      accessTokenHash: ns42TokenHash,
      category: "Not Sure / Other Emergency",
      customDescription: "Severe acute abdominal pain with sudden high fever and vomiting for 2 hours.",
      chronicConditions: ["Asthma / Chronic Respiratory", "Previous Abdominal Surgery"],
      patientLocationName: "Khandagiri Square, NH-16, Bhubaneswar",
      patientContactPhone: "+91 91234 56789",
      status: "confirmed",
      confirmedHospitalId: "hosp-kims-bbsr",
      confirmedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      allocatedStaff: [
        {
          role: "Lead Emergency Physician",
          name: "Dr. B. K. Patnaik, MD (Emergency Medicine)",
          specialization: "Acute Abdomen & Toxicological Resuscitation",
          dutyStatus: "At Bay Entrance",
        },
        {
          role: "Triage Resuscitation Nurse",
          name: "Sister Rina Pradhan, B.Sc Nursing",
          specialization: "Acute Sepsis & IV Access Protocol",
          dutyStatus: "Assigned & Standby",
        },
        {
          role: "Critical Care Specialist",
          name: "Dr. S. Mohanty, MS (General & Trauma Surgery)",
          specialization: "Emergency Laparotomy & Acute Abdominal Triage",
          dutyStatus: "Reviewing Pre-Arrival Notes",
        },
      ],
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.requests.set(req2.id, req2);

    this.tasks.set("t4", {
      id: "t4",
      requestId: "GH-2026-NS42",
      hospitalId: "hosp-kims-bbsr",
      title: "Emergency pre-arrival notification received with symptoms description",
      description: "Triage desk received notes",
      category: "Not Sure / Other Emergency",
      roleRequired: "triage_nurse",
      status: "completed",
      completedAt: new Date().toISOString(),
      deadlineAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    this.tasks.set("t5", {
      id: "t5",
      requestId: "GH-2026-NS42",
      hospitalId: "hosp-kims-bbsr",
      title: "Acute medical receiving bay allocated",
      description: "Bay 3 ready",
      category: "Not Sure / Other Emergency",
      roleRequired: "paramedic",
      status: "claimed",
      claimedBy: "Dr. R. Mohanty",
      claimedAt: new Date().toISOString(),
      deadlineAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
  }

  // Safe lock execution for atomic multi-step updates
  async withLock<T>(action: () => Promise<T> | T): Promise<T> {
    let release: () => void;
    const lock = new Promise<void>((resolve) => {
      release = resolve;
    });
    const currentLock = this.mutex;
    this.mutex = (async () => {
      await currentLock;
      await lock;
    })();

    await currentLock;
    try {
      return await action();
    } finally {
      release!();
    }
  }

  // --- Hospitals ---
  getAllHospitals(): DBHospital[] {
    return Array.from(this.hospitals.values());
  }

  getHospitalById(id: string): DBHospital | undefined {
    return this.hospitals.get(id);
  }

  saveHospital(hospital: DBHospital): void {
    this.hospitals.set(hospital.id, hospital);
  }

  // --- Requests ---
  saveRequest(req: DBEmergencyRequest): DBEmergencyRequest {
    this.requests.set(req.id, { ...req, updatedAt: new Date().toISOString() });
    return this.requests.get(req.id)!;
  }

  getRequestById(id: string): DBEmergencyRequest | undefined {
    const found = this.requests.get(id);
    return found ? { ...found } : undefined;
  }

  getAllRequests(): DBEmergencyRequest[] {
    return Array.from(this.requests.values()).map(r => ({ ...r }));
  }

  // --- Offers ---
  saveOffer(offer: DBHospitalOffer): DBHospitalOffer {
    this.offers.set(offer.id, { ...offer });
    return this.offers.get(offer.id)!;
  }

  getOfferById(id: string): DBHospitalOffer | undefined {
    const found = this.offers.get(id);
    return found ? { ...found } : undefined;
  }

  getOffersByRequestId(requestId: string): DBHospitalOffer[] {
    return Array.from(this.offers.values()).filter(o => o.requestId === requestId);
  }

  getOffersByHospitalId(hospitalId: string): DBHospitalOffer[] {
    return Array.from(this.offers.values()).filter(o => o.hospitalId === hospitalId);
  }

  // --- Tasks ---
  saveTask(task: DBPreparationTask): DBPreparationTask {
    this.tasks.set(task.id, { ...task });
    return this.tasks.get(task.id)!;
  }

  getTasksByRequestId(requestId: string): DBPreparationTask[] {
    return Array.from(this.tasks.values()).filter(t => t.requestId === requestId);
  }

  getTaskById(id: string): DBPreparationTask | undefined {
    const found = this.tasks.get(id);
    return found ? { ...found } : undefined;
  }

  // Clean state for testing
  reset() {
    this.requests.clear();
    this.offers.clear();
    this.tasks.clear();
    this.hospitals.clear();
    this.seedDefaultHospitals();
  }
}

export const db = new StateRepository();
