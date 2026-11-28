"use client";

import {
  EmergencyRequest,
  EmergencyCategory,
  PreparationTaskItem,
  EscalationLevel,
  EmergencyStatus,
  AuditLogEntry,
  EmergencyStats,
  StaffRole,
  PatientPreArrivalInfo,
  RoleInstructionItem,
  PatientConditionStatus,
  PatientConditionReport,
} from "./types";
import { generateRequestId } from "../utils/request-id";

// Real distinct healthcare personnel per role (Equipment removed as it is decided post-arrival)
export const STAFF_ROSTER: Record<StaffRole, { name: string; title: string }[]> = {
  "Emergency Doctor": [
    { name: "Dr. Arvind Rao", title: "Senior Emergency Physician" },
    { name: "Dr. Meenakshi Sundaram", title: "Attending Emergency Lead" },
    { name: "Dr. Kabir Sethi", title: "Trauma Critical Care Specialist" },
    { name: "Dr. Ananya Roy", title: "Acute Resuscitation Consultant" },
  ],
  "Nursing Staff": [
    { name: "Nurse Priya Sharma", title: "Senior Resuscitation Nurse" },
    { name: "Nurse Sunita Verma", title: "Charge Nurse (Trauma Bay)" },
    { name: "Nurse Deepa Nair", title: "Emergency Triage Staff Nurse" },
    { name: "Nurse Rohit Mathew", title: "Cardiac Intensive Care Nurse" },
  ],
  "Reception Coordinator": [
    { name: "Coordinator Amit Deshmukh", title: "ED Red Zone Bay Manager" },
    { name: "Admit Officer Neha Kapoor", title: "Emergency Triage Desk Officer" },
    { name: "Officer Tanvi Joshi", title: "Ambulance Reception Coordinator" },
  ],
};

export function getDefaultStaffForRole(
  role: StaffRole,
  appointedDoctor?: string
): { name: string; title: string } {
  switch (role) {
    case "Emergency Doctor":
      return {
        name: appointedDoctor || "Dr. Arvind Rao",
        title: "Senior Emergency Physician",
      };
    case "Nursing Staff":
      return {
        name: "Nurse Priya Sharma",
        title: "Senior Resuscitation Nurse",
      };
    case "Reception Coordinator":
      return {
        name: "Coordinator Amit Deshmukh",
        title: "ED Red Zone Bay Manager",
      };
  }
}

export const CATEGORY_TASKS: Record<
  EmergencyCategory,
  { title: string; description: string; role: StaffRole }[]
> = {
  "Chest Pain": [
    {
      title: "Physician & STEMI Protocol Activation",
      description: "Emergency Physician verifies clinical history and activates Cath Lab interventional standby.",
      role: "Emergency Doctor",
    },
    {
      title: "Resuscitation Bay & 12-Lead ECG Setup",
      description: "Set up resuscitation bay 1, continuous cardiac monitor, and calibrate 12-lead ECG machine.",
      role: "Nursing Staff",
    },
    {
      title: "Red Zone Bay 1 Clearance & Stretcher",
      description: "Clear primary trauma ambulance ramp and secure direct gurney handover path to Bay 1.",
      role: "Reception Coordinator",
    },
  ],
  "Stroke Symptoms": [
    {
      title: "Acute Stroke Code & Neurologist Alert",
      description: "Alert on-call neurologist, verify onset time window, and initiate fast-track thrombolysis pathway.",
      role: "Emergency Doctor",
    },
    {
      title: "Dual IV Access & Point-of-Care Glucose Kit",
      description: "Prepare 18-gauge dual IV cannulas, vitals monitor, and point-of-care fingerstick blood glucose.",
      role: "Nursing Staff",
    },
    {
      title: "Fast-Track Stroke Stretcher Pre-Staging",
      description: "Stage dedicated stroke stretcher directly at ambulance trauma entry for zero-delay transfer.",
      role: "Reception Coordinator",
    },
  ],
  "Serious Bleeding": [
    {
      title: "Trauma Team Lead & Blood Bank Urgent Order",
      description: "Assign trauma team lead and dispatch urgent STAT crossmatch order for 4 units O-negative blood.",
      role: "Emergency Doctor",
    },
    {
      title: "Massive Transfusion Kit & Pressure Infuser",
      description: "Prepare rapid infusion pump, warming blanket, pressure infusers, and mechanical tourniquets.",
      role: "Nursing Staff",
    },
    {
      title: "Trauma Bay 2 Direct Access & Ambulance Route",
      description: "Clear trauma resuscitation bay 2 and direct incoming ambulance to Red Entry Gate A.",
      role: "Reception Coordinator",
    },
  ],
  "Severe Breathing Difficulty": [
    {
      title: "Emergency Airway Assessment & RSI Readiness",
      description: "Assign senior emergency physician to review difficult airway kit and rapid sequence intubation (RSI).",
      role: "Emergency Doctor",
    },
    {
      title: "High-Flow Oxygen & In-Line Nebulizer Circuit",
      description: "Set up high-flow nasal cannula / non-rebreather mask and inline bronchodilator circuit.",
      role: "Nursing Staff",
    },
    {
      title: "Negative Pressure Isolation Bay Clearance",
      description: "Prepare negative airflow resuscitation bay and stage oxygen transport cylinder at bay door.",
      role: "Reception Coordinator",
    },
  ],
};

// Detailed instructions for each clinical role (Doctor, Nurse, Reception)
export function getRoleInstructions(
  category: EmergencyCategory,
  allottedBed: string,
  appointedDoctor: string
): RoleInstructionItem[] {
  switch (category) {
    case "Chest Pain":
      return [
        {
          role: "Emergency Doctor",
          appointedPersonnel: appointedDoctor,
          immediateAction: "Review pre-arrival symptoms and activate acute coronary STEMI code standby.",
          stepByStepProtocol: [
            "1. Stand by at " + allottedBed + " for immediate patient arrival.",
            "2. Execute 10-minute target for 12-lead ECG review upon door entry.",
            "3. Notify Interventional Cardiologist on call if ST-elevation is confirmed.",
            "4. Review loading doses of antiplatelet therapy (Aspirin 325mg chewable + P2Y12 inhibitor).",
          ],
        },
        {
          role: "Nursing Staff",
          appointedPersonnel: "Nurse Priya Sharma",
          immediateAction: "Prepare Resuscitation Bay, telemetry monitoring leads, and bedside IV access tray.",
          stepByStepProtocol: [
            "1. Set up continuous 3-lead / 5-lead telemetry monitor at " + allottedBed + ".",
            "2. Lay out bilateral 18G/20G IV catheters, vacutainers for cardiac enzymes, and saline flushes.",
            "3. Prepare oxygen nasal cannula running at 2-4 L/min standby.",
            "4. Stage sublingual nitroglycerin and Aspirin chewables as per ED standing orders.",
          ],
        },
        {
          role: "Reception Coordinator",
          appointedPersonnel: "Coordinator Amit Deshmukh",
          immediateAction: "Secure direct vehicle access and clear pathway to " + allottedBed + ".",
          stepByStepProtocol: [
            "1. Reserve " + allottedBed + " in ED Bed Management System.",
            "2. Clear ambulance reception bay and station gurney at Red Zone Entry.",
            "3. Alert security to keep transit corridor unobstructed from ambulance to " + allottedBed + ".",
          ],
        },
      ];

    case "Stroke Symptoms":
      return [
        {
          role: "Emergency Doctor",
          appointedPersonnel: appointedDoctor,
          immediateAction: "Initiate Acute Stroke Code and alert Stroke Neurologist on-call.",
          stepByStepProtocol: [
            "1. Confirm exact 'Last Known Well' (LKW) timestamp upon ambulance handover.",
            "2. Perform rapid pre-CT NIH Stroke Scale (NIHSS) assessment at " + allottedBed + ".",
            "3. Expedite patient directly to CT console (target door-to-needle < 45 minutes).",
            "4. Screen for IV thrombolysis (Alteplase/Tenecteplase) eligibility and endovascular thrombectomy.",
          ],
        },
        {
          role: "Nursing Staff",
          appointedPersonnel: "Nurse Sunita Verma",
          immediateAction: "Prepare dual large-bore IVs, blood draw, and fingerstick glucose kit.",
          stepByStepProtocol: [
            "1. Stage bedside glucometer (rule out hypoglycemia immediately on arrival).",
            "2. Place dual 18-gauge IV lines for potential CT angiography contrast infusion.",
            "3. Connect non-invasive blood pressure cuff (maintain BP < 185/110 mmHg if thrombolysis planned).",
            "4. Keep patient NPO (strict nil by mouth) until swallowing screen completed.",
          ],
        },
        {
          role: "Reception Coordinator",
          appointedPersonnel: "Coordinator Amit Deshmukh",
          immediateAction: "Pre-stage CT-compatible transport stretcher at ambulance bay.",
          stepByStepProtocol: [
            "1. Reserve " + allottedBed + " and register priority stroke alert.",
            "2. Ensure dedicated CT transfer stretcher is standing by at ambulance entrance.",
            "3. Lock express elevator for priority trauma/stroke transit to radiology suite.",
          ],
        },
      ];

    case "Serious Bleeding":
      return [
        {
          role: "Emergency Doctor",
          appointedPersonnel: appointedDoctor,
          immediateAction: "Assume Trauma Team Lead and order immediate Massive Transfusion Protocol (MTP).",
          stepByStepProtocol: [
            "1. Stand by in " + allottedBed + " in full personal protective gear (lead apron, splash shield).",
            "2. Primary survey: <C> Catastrophic Hemorrhage, Airway, Breathing, Circulation.",
            "3. Coordinate with blood bank for urgent 4 units O-negative PRBCs and 4 units FFP.",
            "4. Perform bedside eFAST ultrasound to evaluate abdominal/pleural free fluid.",
          ],
        },
        {
          role: "Nursing Staff",
          appointedPersonnel: "Nurse Deepa Nair",
          immediateAction: "Stage Rapid Infuser, pressure bags, and tourniquet reinforcement pack.",
          stepByStepProtocol: [
            "1. Prime rapid blood infuser (Belmont / Level 1) with warm normal saline.",
            "2. Prepare major hemorrhage dressing pack, hemostatic gauze, and commercial tourniquets.",
            "3. Place two large-bore (14G / 16G) peripheral IV lines or prep central venous line.",
            "4. Connect continuous blood pressure, pulse, and temperature monitoring.",
          ],
        },
        {
          role: "Reception Coordinator",
          appointedPersonnel: "Coordinator Amit Deshmukh",
          immediateAction: "Clear Bay 2 and establish direct uninhibited corridor from trauma gate.",
          stepByStepProtocol: [
            "1. Reserve " + allottedBed + " and lock door to non-essential personnel.",
            "2. Alert blood bank runner to stage at lab dispatch window for blood cooler delivery.",
            "3. Coordinate ambulance entrance gate to guide emergency vehicle directly to Red Bay.",
          ],
        },
      ];

    case "Severe Breathing Difficulty":
      return [
        {
          role: "Emergency Doctor",
          appointedPersonnel: appointedDoctor,
          immediateAction: "Assign airway physician for urgent assessment and RSI standby.",
          stepByStepProtocol: [
            "1. Assess airway patency, work of breathing, and bilateral air entry upon arrival.",
            "2. Review Rapid Sequence Intubation (RSI) drug kit (Etomidate/Ketamine + Rocuronium).",
            "3. Decide between non-invasive ventilation (BiPAP/CPAP) vs. endotracheal intubation.",
            "4. Order STAT arterial blood gas (ABG) and bedside chest radiography.",
          ],
        },
        {
          role: "Nursing Staff",
          appointedPersonnel: "Nurse Priya Sharma",
          immediateAction: "Stage high-flow oxygen delivery and set up inline nebulizer circuit.",
          stepByStepProtocol: [
            "1. Connect high-flow nasal cannula or non-rebreather mask to oxygen regulator.",
            "2. Prepare inline nebulization with Salbutamol (2.5mg) + Ipratropium (500mcg).",
            "3. Attach continuous pulse oximeter probe and cardiorespiratory leads.",
            "4. Stage emergency intubation tray at head of " + allottedBed + ".",
          ],
        },
        {
          role: "Reception Coordinator",
          appointedPersonnel: "Coordinator Amit Deshmukh",
          immediateAction: "Prepare Negative Pressure Isolation Bay and verify oxygen cylinders.",
          stepByStepProtocol: [
            "1. Allocate " + allottedBed + " and activate negative airflow ventilation.",
            "2. Verify oxygen transport cylinder is fully charged for transit.",
            "3. Ensure respiratory isolation signage is placed at bay entrance.",
          ],
        },
      ];
  }
}

function createPreparationTasks(
  requestId: string,
  category: EmergencyCategory
): PreparationTaskItem[] {
  const configs = CATEGORY_TASKS[category];
  return configs.map((cfg, idx) => ({
    id: `task-${requestId}-${idx + 1}`,
    requestId,
    title: cfg.title,
    description: cfg.description,
    assignedRole: cfg.role,
    status: "PENDING",
  }));
}

// Initial cases start as NOTIFIED (Pending Hospital Acceptance!)
const INITIAL_EMERGENCIES: EmergencyRequest[] = [
  {
    id: "req-1",
    requestId: "GH-8942",
    category: "Chest Pain",
    patient: {
      name: "Rajesh Kumar",
      age: 58,
      gender: "Male",
      bloodGroup: "B+ve",
      contactPhone: "+91 98112 34567",
      attendantName: "Vikram Kumar (Son)",
      chiefComplaint: "Severe crushing retrosternal chest pain radiating to left arm for the past 25 minutes, heavy sweating.",
    },
    userLocation: {
      address: "MG Road, Sector 14, Near City Metro",
      distanceKm: 3.2,
      etaMinutes: 6,
    },
    hospitalId: "hosp-apollo-1",
    hospitalName: "Apollo Emergency & Trauma Centre",
    status: "NOTIFIED",
    createdAt: new Date(Date.now() - 55 * 1000).toISOString(),
    escalationLevel: "reminder",
    elapsedSeconds: 55,
    tasks: createPreparationTasks("GH-8942", "Chest Pain"),
  },
  {
    id: "req-2",
    requestId: "GH-4318",
    category: "Stroke Symptoms",
    patient: {
      name: "Sunita Devi",
      age: 64,
      gender: "Female",
      bloodGroup: "O+ve",
      contactPhone: "+91 97234 56789",
      attendantName: "Ramesh Devi (Husband)",
      chiefComplaint: "Sudden right-sided facial weakness, unable to lift right arm, slurred speech started 40 mins ago.",
    },
    userLocation: {
      address: "Ring Road Expressway, Exit 4B",
      distanceKm: 6.8,
      etaMinutes: 11,
    },
    hospitalId: "hosp-apollo-1",
    hospitalName: "Apollo Emergency & Trauma Centre",
    status: "NOTIFIED",
    createdAt: new Date(Date.now() - 25 * 1000).toISOString(),
    escalationLevel: "normal",
    elapsedSeconds: 25,
    tasks: createPreparationTasks("GH-4318", "Stroke Symptoms"),
  },
  {
    id: "req-3",
    requestId: "GH-2180",
    category: "Serious Bleeding",
    patient: {
      name: "Anil Verma",
      age: 32,
      gender: "Male",
      bloodGroup: "A+ve",
      contactPhone: "+91 99012 87654",
      attendantName: "Pooja Verma (Sister)",
      chiefComplaint: "Road accident; deep laceration on right thigh with heavy ongoing bleeding, pressure bandage applied.",
    },
    userLocation: {
      address: "Industrial Area Phase 2, Gate 3",
      distanceKm: 5.1,
      etaMinutes: 9,
    },
    hospitalId: "hosp-apollo-1",
    hospitalName: "Apollo Emergency & Trauma Centre",
    status: "NOTIFIED",
    createdAt: new Date(Date.now() - 105 * 1000).toISOString(),
    escalationLevel: "amber",
    elapsedSeconds: 105,
    tasks: createPreparationTasks("GH-2180", "Serious Bleeding"),
  },
];

// Initial closed cases with DISTINCT staff names for all 4 roles!
const INITIAL_CLOSED_CASES: EmergencyRequest[] = [
  {
    id: "closed-1",
    requestId: "GH-7731",
    category: "Severe Breathing Difficulty",
    patient: {
      name: "Mohan Lal Gupta",
      age: 71,
      gender: "Male",
      bloodGroup: "O-ve",
      contactPhone: "+91 98450 11223",
      attendantName: "Sanjay Gupta (Son)",
      chiefComplaint: "Acute shortness of breath, gasping for air, history of COPD.",
    },
    userLocation: {
      address: "Green Park Avenue, Block C",
      distanceKm: 2.4,
      etaMinutes: 5,
    },
    hospitalId: "hosp-apollo-1",
    hospitalName: "Apollo Emergency & Trauma Centre",
    status: "CLOSED",
    allottedBed: "Resuscitation Bay 1 (Negative Pressure)",
    appointedDoctor: "Dr. Arvind Rao",
    currentCondition: {
      status: "Guarded / Serious",
      notes: "Severe bronchospasm and tachypnea on arrival; improved after 2 rounds of bronchodilators and high-flow cannula. Patient stabilized for ward handover.",
      reportedBy: "Dr. Arvind Rao",
      reportedRole: "Emergency Doctor",
      reportedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    },
    createdAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
    acceptedAt: new Date(Date.now() - 48 * 60 * 1000).toISOString(),
    acceptedBy: "Dr. Arvind Rao",
    arrivedAt: new Date(Date.now() - 38 * 60 * 1000).toISOString(),
    closedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    escalationLevel: "normal",
    elapsedSeconds: 1800,
    tasks: [
      {
        id: "t-closed-1",
        requestId: "GH-7731",
        title: "Emergency Airway Assessment & RSI Readiness",
        description: "Assign senior emergency physician to review difficult airway kit and RSI drugs.",
        assignedRole: "Emergency Doctor",
        status: "COMPLETED",
        claimedBy: "Dr. Arvind Rao",
        claimedRole: "Emergency Doctor",
        claimedAt: new Date(Date.now() - 46 * 60 * 1000).toISOString(),
        completedAt: new Date(Date.now() - 36 * 60 * 1000).toISOString(),
      },
      {
        id: "t-closed-2",
        requestId: "GH-7731",
        title: "High-Flow Oxygen & In-Line Nebulizer Circuit",
        description: "Set up high-flow oxygen mask and inline bronchodilator circuit.",
        assignedRole: "Nursing Staff",
        status: "COMPLETED",
        claimedBy: "Nurse Priya Sharma",
        claimedRole: "Nursing Staff",
        claimedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        completedAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      },
      {
        id: "t-closed-3",
        requestId: "GH-7731",
        title: "Negative Pressure Isolation Bay Clearance",
        description: "Prepare negative airflow resuscitation bay and stage oxygen transport cylinder.",
        assignedRole: "Reception Coordinator",
        status: "COMPLETED",
        claimedBy: "Coordinator Amit Deshmukh",
        claimedRole: "Reception Coordinator",
        claimedAt: new Date(Date.now() - 47 * 60 * 1000).toISOString(),
        completedAt: new Date(Date.now() - 37 * 60 * 1000).toISOString(),
      },
    ],
  },
  {
    id: "closed-2",
    requestId: "GH-5092",
    category: "Stroke Symptoms",
    patient: {
      name: "Vikrant Joshi",
      age: 49,
      gender: "Male",
      bloodGroup: "B+ve",
      contactPhone: "+91 98330 44556",
      attendantName: "Kavita Joshi (Wife)",
      chiefComplaint: "Sudden slurred speech, facial numbness reported during transit.",
    },
    userLocation: {
      address: "Outer Bypass Road, Kilometre 14",
      distanceKm: 8.5,
      etaMinutes: 14,
    },
    hospitalId: "hosp-apollo-1",
    hospitalName: "Apollo Emergency & Trauma Centre",
    status: "REJECTED",
    rejectReason: "ED Capacity Exhausted (No Resuscitation Bays Available)",
    notes: "Rejected by hospital: ED Capacity Exhausted (No Resuscitation Bays Available). Rerouted to tertiary stroke center.",
    createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    rejectedAt: new Date(Date.now() - 88 * 60 * 1000).toISOString(),
    escalationLevel: "normal",
    elapsedSeconds: 120,
    tasks: [],
  },
];

// Bed assignment pool per category
const BED_POOL: Record<EmergencyCategory, string[]> = {
  "Chest Pain": [
    "Cardiac Resuscitation Bay 1 (Red Zone - Bed A)",
    "Cardiac Care Bay 2 (Red Zone - Bed B)",
  ],
  "Stroke Symptoms": [
    "Acute Stroke Fast-Track Bay 3 (CT Adjacent)",
    "Neuro Trauma Bay 4 (Red Zone)",
  ],
  "Serious Bleeding": [
    "Major Trauma Bay 1 (Rapid Infusion Station)",
    "Trauma Resuscitation Bay 2 (Surgical Access)",
  ],
  "Severe Breathing Difficulty": [
    "Isolation Resuscitation Bay 5 (Negative Airflow)",
    "Critical Airway Bay 6 (High-Flow Circuit)",
  ],
};

const DOCTOR_POOL = [
  "Dr. Arvind Rao",
  "Dr. Meenakshi Sundaram",
  "Dr. Kabir Sethi",
  "Dr. Ananya Roy",
];

class EmergencyStateManager {
  private activeEmergencies: EmergencyRequest[] = INITIAL_EMERGENCIES;
  private closedEmergencies: EmergencyRequest[] = INITIAL_CLOSED_CASES;
  private auditLog: AuditLogEntry[] = [];
  private listeners: Set<() => void> = new Set();
  private timer: NodeJS.Timeout | null = null;
  public soundEnabled: boolean = true;

  constructor() {
    if (typeof window !== "undefined") {
      this.startTimer();
    }
  }

  private startTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.activeEmergencies = this.activeEmergencies.map((req) => {
        const elapsed = Math.floor(
          (Date.now() - new Date(req.createdAt).getTime()) / 1000
        );
        let newLevel: EscalationLevel = "normal";

        if (elapsed >= 180) {
          newLevel = "red";
        } else if (elapsed >= 90) {
          newLevel = "amber";
        } else if (elapsed >= 40) {
          newLevel = "reminder";
        }

        return {
          ...req,
          elapsedSeconds: elapsed,
          escalationLevel: newLevel,
        };
      });

      this.notify();
    }, 1000);
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  private logAudit(
    requestId: string,
    action: string,
    actor: string,
    role: string,
    details?: string
  ) {
    this.auditLog.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      requestId,
      action,
      actor,
      role,
      timestamp: new Date().toISOString(),
      details,
    });
  }

  public getActive(): EmergencyRequest[] {
    return [...this.activeEmergencies].sort((a, b) => {
      const urgencyRank = { red: 3, amber: 2, reminder: 1, normal: 0 };
      const diff = urgencyRank[b.escalationLevel] - urgencyRank[a.escalationLevel];
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  public getClosed(): EmergencyRequest[] {
    return [...this.closedEmergencies].sort(
      (a, b) =>
        new Date(b.closedAt || b.createdAt).getTime() -
        new Date(a.closedAt || a.createdAt).getTime()
    );
  }

  public getById(id: string): EmergencyRequest | undefined {
    return (
      this.activeEmergencies.find((e) => e.id === id || e.requestId === id) ||
      this.closedEmergencies.find((e) => e.id === id || e.requestId === id)
    );
  }

  public getAuditLog(requestId?: string): AuditLogEntry[] {
    if (requestId) {
      return this.auditLog.filter((l) => l.requestId === requestId);
    }
    return this.auditLog;
  }

  public getStats(): EmergencyStats {
    const activeCount = this.activeEmergencies.length;
    const acceptedCount = this.activeEmergencies.filter(
      (e) => e.status === "ACCEPTED" || e.status === "ARRIVED"
    ).length;
    const arrivedToday =
      this.closedEmergencies.length +
      this.activeEmergencies.filter((e) => e.status === "ARRIVED").length;
    const escalatedCount = this.activeEmergencies.filter(
      (e) => e.escalationLevel === "amber" || e.escalationLevel === "red"
    ).length;

    return {
      activeCount,
      acceptedCount,
      arrivedToday,
      escalatedCount,
    };
  }

  // Accept Emergency Case:
  // Automatically ALLOTS an emergency bed and APPOINTS an emergency doctor!
  public acceptCase(
    requestId: string,
    preferredDoctor?: string
  ): boolean {
    let success = false;

    this.activeEmergencies = this.activeEmergencies.map((req) => {
      if (req.id !== requestId && req.requestId !== requestId) return req;
      if (req.status === "ACCEPTED" || req.status === "ARRIVED") return req;

      success = true;

      // 1. Automatically allot an emergency bed based on category
      const beds = BED_POOL[req.category];
      const allottedBed = beds[Math.floor(Math.random() * beds.length)];

      // 2. Automatically appoint an emergency doctor
      const appointedDoctor =
        preferredDoctor ||
        DOCTOR_POOL[Math.floor(Math.random() * DOCTOR_POOL.length)];

      // 3. Generate detailed clinical instructions for each role
      const instructions = getRoleInstructions(
        req.category,
        allottedBed,
        appointedDoctor
      );

      // 4. Automatically claim the Doctor task for the appointed doctor!
      const updatedTasks = req.tasks.map((task) => {
        if (task.assignedRole === "Emergency Doctor") {
          return {
            ...task,
            status: "CLAIMED" as const,
            claimedBy: appointedDoctor,
            claimedRole: "Emergency Doctor" as StaffRole,
            claimedAt: new Date().toISOString(),
          };
        }
        return task;
      });

      return {
        ...req,
        status: "ACCEPTED" as const,
        acceptedAt: new Date().toISOString(),
        acceptedBy: appointedDoctor,
        allottedBed,
        appointedDoctor,
        tasks: updatedTasks,
        instructions,
      };
    });

    if (success) {
      const updatedReq = this.getById(requestId);
      this.logAudit(
        requestId,
        "CASE_ACCEPTED_AND_BED_ALLOTTED",
        updatedReq?.appointedDoctor || "Emergency Department",
        "Emergency Doctor",
        `Case accepted. ${updatedReq?.allottedBed} automatically allotted. ${updatedReq?.appointedDoctor} appointed as attending.`
      );
      this.notify();
    }
    return success;
  }

  // Reject Emergency Case - ONLY permitted if NOT yet accepted
  public rejectCase(
    requestId: string,
    reason: string,
    staffName: string = "ED Triage Lead"
  ): boolean {
    const target = this.activeEmergencies.find(
      (e) => e.id === requestId || e.requestId === requestId
    );
    if (!target) return false;

    if (target.status === "ACCEPTED" || target.status === "ARRIVED") {
      alert("This case has already been accepted and cannot be rejected.");
      return false;
    }

    const targetIndex = this.activeEmergencies.findIndex(
      (e) => e.id === requestId || e.requestId === requestId
    );

    const rejectedItem: EmergencyRequest = {
      ...target,
      status: "REJECTED",
      rejectedAt: new Date().toISOString(),
      rejectReason: reason,
      notes: `Rejected by hospital: ${reason}`,
    };

    this.activeEmergencies.splice(targetIndex, 1);
    this.closedEmergencies.unshift(rejectedItem);

    this.logAudit(
      requestId,
      "CASE_REJECTED",
      staffName,
      "Emergency Duty Lead",
      `Reason: ${reason}`
    );
    this.notify();
    return true;
  }

  // Claim Allotted Duty (Doctor, Nurse, Imaging, Reception) with DISTINCT personnel
  public claimTask(
    requestId: string,
    taskId: string,
    staffName: string,
    staffRole: StaffRole
  ): boolean {
    let success = false;
    this.activeEmergencies = this.activeEmergencies.map((req) => {
      if (req.id !== requestId && req.requestId !== requestId) return req;

      const updatedTasks = req.tasks.map((task) => {
        if (task.id === taskId && task.status === "PENDING") {
          success = true;
          return {
            ...task,
            status: "CLAIMED" as const,
            claimedBy: staffName,
            claimedRole: staffRole,
            claimedAt: new Date().toISOString(),
          };
        }
        return task;
      });

      return {
        ...req,
        tasks: updatedTasks,
      };
    });

    if (success) {
      this.logAudit(
        requestId,
        "DUTY_CLAIMED",
        staffName,
        staffRole,
        `${staffRole} duty claimed by ${staffName}`
      );
      this.notify();
    }
    return success;
  }

  // Complete Task
  public completeTask(requestId: string, taskId: string, staffName: string = "Staff"): void {
    this.activeEmergencies = this.activeEmergencies.map((req) => {
      if (req.id !== requestId && req.requestId !== requestId) return req;
      return {
        ...req,
        tasks: req.tasks.map((t) =>
          t.id === taskId
            ? { ...t, status: "COMPLETED" as const, completedAt: new Date().toISOString() }
            : t
        ),
      };
    });
    this.logAudit(requestId, "TASK_COMPLETED", staffName, "Staff", `Preparation task verified complete`);
    this.notify();
  }

  // Mark Patient as Arrived
  public markArrived(requestId: string, staffName: string = "Triage Coordinator"): void {
    this.activeEmergencies = this.activeEmergencies.map((req) => {
      if (req.id !== requestId && req.requestId !== requestId) return req;
      return {
        ...req,
        status: "ARRIVED" as const,
        arrivedAt: new Date().toISOString(),
      };
    });

    this.logAudit(
      requestId,
      "PATIENT_ARRIVED",
      staffName,
      "Triage Coordinator",
      "Patient reached hospital resuscitation bay"
    );
    this.notify();
  }

  // Report or Update Patient Condition (e.g. Critical, Guarded, Stable)
  public reportCondition(
    requestId: string,
    conditionStatus: PatientConditionStatus,
    notes: string,
    reporterName: string = "Dr. Arvind Rao",
    reporterRole: StaffRole = "Emergency Doctor"
  ): boolean {
    let success = false;
    this.activeEmergencies = this.activeEmergencies.map((req) => {
      if (req.id !== requestId && req.requestId !== requestId) return req;
      success = true;
      const report: PatientConditionReport = {
        status: conditionStatus,
        notes,
        reportedBy: reporterName,
        reportedRole: reporterRole,
        reportedAt: new Date().toISOString(),
      };
      return {
        ...req,
        currentCondition: report,
      };
    });

    if (success) {
      this.logAudit(
        requestId,
        "REPORT_CONDITION",
        reporterName,
        reporterRole,
        `Reported condition: ${conditionStatus} - ${notes}`
      );
      this.notify();
    }
    return success;
  }

  // Close Case
  public closeCase(requestId: string, staffName: string = "Duty Lead", notes?: string): void {
    const targetIndex = this.activeEmergencies.findIndex(
      (e) => e.id === requestId || e.requestId === requestId
    );
    if (targetIndex === -1) return;

    const item = this.activeEmergencies[targetIndex];
    const closedItem: EmergencyRequest = {
      ...item,
      status: "CLOSED",
      closedAt: new Date().toISOString(),
      notes: notes || "Emergency intake completed and handed over to inpatient clinical specialty.",
      tasks: item.tasks.map((t) => {
        const defaultStaff = getDefaultStaffForRole(t.assignedRole, item.appointedDoctor);
        return {
          ...t,
          status: "COMPLETED" as const,
          claimedBy: t.claimedBy || defaultStaff.name,
          claimedRole: t.claimedRole || t.assignedRole,
          completedAt: t.completedAt || new Date().toISOString(),
        };
      }),
    };

    this.activeEmergencies.splice(targetIndex, 1);
    this.closedEmergencies.unshift(closedItem);

    this.logAudit(
      requestId,
      "CASE_CLOSED",
      staffName,
      "Emergency Duty Lead",
      notes || "Closed case after patient reception"
    );
    this.notify();
  }

  // Simulate an incoming emergency alert
  public simulateIncomingEmergency(customCategory?: EmergencyCategory): EmergencyRequest {
    const categories: EmergencyCategory[] = [
      "Chest Pain",
      "Stroke Symptoms",
      "Serious Bleeding",
      "Severe Breathing Difficulty",
    ];
    const category =
      customCategory ||
      categories[Math.floor(Math.random() * categories.length)];

    const patients: PatientPreArrivalInfo[] = [
      {
        name: "Devendra Singhania",
        age: 62,
        gender: "Male",
        bloodGroup: "O+ve",
        contactPhone: "+91 98200 44551",
        attendantName: "Aarti Singhania (Wife)",
        chiefComplaint: "Acute central chest tightness, sweating, breathlessness for 30 minutes.",
      },
      {
        name: "Kavita Rathi",
        age: 48,
        gender: "Female",
        bloodGroup: "B+ve",
        contactPhone: "+91 97110 99887",
        attendantName: "Pradeep Rathi (Brother)",
        chiefComplaint: "Severe sudden dizziness, slurred speech, weakness on left side.",
      },
      {
        name: "Manish Pandey",
        age: 36,
        gender: "Male",
        bloodGroup: "AB+ve",
        contactPhone: "+91 99881 22334",
        attendantName: "Rohan Pandey (Friend)",
        chiefComplaint: "Deep cut on forearm from machinery, heavy bleeding under cloth compression.",
      },
      {
        name: "Suresh Chandra",
        age: 55,
        gender: "Male",
        bloodGroup: "O+ve",
        contactPhone: "+91 98711 22445",
        attendantName: "Meena Chandra (Wife)",
        chiefComplaint: "Severe wheezing and struggle to breathe, inhaler not providing relief.",
      },
    ];
    const patient = patients[Math.floor(Math.random() * patients.length)];

    const locations = [
      { address: "Central Ring Road near Cyber City", distanceKm: 2.8, etaMinutes: 5 },
      { address: "National Highway 48, Toll Plaza", distanceKm: 7.2, etaMinutes: 12 },
      { address: "Outer Ring Rd, Flyover Pier 42", distanceKm: 4.1, etaMinutes: 8 },
      { address: "Old City Market, North Plaza", distanceKm: 1.8, etaMinutes: 4 },
    ];
    const loc = locations[Math.floor(Math.random() * locations.length)];
    const reqId = generateRequestId();

    const newReq: EmergencyRequest = {
      id: `req-${Date.now()}`,
      requestId: reqId,
      category,
      patient,
      userLocation: loc,
      hospitalId: "hosp-apollo-1",
      hospitalName: "Apollo Emergency & Trauma Centre",
      status: "NOTIFIED",
      createdAt: new Date().toISOString(),
      escalationLevel: "normal",
      elapsedSeconds: 0,
      tasks: createPreparationTasks(reqId, category),
    };

    this.activeEmergencies.unshift(newReq);
    this.logAudit(
      reqId,
      "ALERT_RECEIVED",
      "Emergency Dispatch",
      "Pre-Arrival Inflow",
      `New request received for ${patient.name} (${category})`
    );

    this.notify();
    return newReq;
  }
}

export const emergencyManager = new EmergencyStateManager();
