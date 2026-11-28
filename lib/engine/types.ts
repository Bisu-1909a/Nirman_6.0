export type EmergencyCategory =
  | "Chest Pain"
  | "Stroke Symptoms"
  | "Serious Bleeding"
  | "Severe Breathing Difficulty";

export type EmergencyStatus =
  | "NOTIFIED"
  | "ACCEPTED"
  | "ARRIVED"
  | "CLOSED"
  | "REJECTED";

export type EscalationLevel = "normal" | "reminder" | "amber" | "red";

// Equipment section removed as it will be decided after reaching hospital only
export type StaffRole =
  | "Emergency Doctor"
  | "Nursing Staff"
  | "Reception Coordinator";

export type TaskStatus = "PENDING" | "CLAIMED" | "COMPLETED";

export type PatientConditionStatus =
  | "Critical"
  | "Guarded / Serious"
  | "Stable"
  | "Deteriorating"
  | "Under Resuscitation";

export interface PatientConditionReport {
  status: PatientConditionStatus;
  notes: string;
  reportedBy: string;
  reportedRole: StaffRole;
  reportedAt: string;
}

export interface PatientPreArrivalInfo {
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  bloodGroup?: string;
  contactPhone: string;
  attendantName: string;
  chiefComplaint: string;
}

export interface RoleInstructionItem {
  role: StaffRole;
  appointedPersonnel: string;
  immediateAction: string;
  stepByStepProtocol: string[];
}

export interface PreparationTaskItem {
  id: string;
  requestId: string;
  title: string;
  description: string;
  assignedRole: StaffRole;
  status: TaskStatus;
  claimedBy?: string;
  claimedRole?: StaffRole;
  claimedAt?: string;
  completedAt?: string;
}

export interface EmergencyRequest {
  id: string;
  requestId: string;
  category: EmergencyCategory;
  patient: PatientPreArrivalInfo;
  userLocation: {
    address: string;
    distanceKm: number;
    etaMinutes: number;
  };
  hospitalId: string;
  hospitalName: string;
  status: EmergencyStatus;
  createdAt: string; // ISO
  acceptedAt?: string;
  acceptedBy?: string;
  allottedBed?: string; // Automatically allotted upon acceptance
  appointedDoctor?: string; // Automatically appointed upon acceptance
  arrivedAt?: string;
  closedAt?: string;
  rejectedAt?: string;
  rejectReason?: string;
  notes?: string;
  tasks: PreparationTaskItem[];
  instructions?: RoleInstructionItem[];
  currentCondition?: PatientConditionReport;
  escalationLevel: EscalationLevel;
  elapsedSeconds: number;
}

export interface AuditLogEntry {
  id: string;
  requestId: string;
  action: string;
  actor: string;
  role: string;
  timestamp: string;
  details?: string;
}

export interface EmergencyStats {
  activeCount: number;
  acceptedCount: number;
  arrivedToday: number;
  escalatedCount: number;
}
