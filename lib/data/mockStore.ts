// GoldenHour Domain Data Store — Patient & Family Perspective
// No numeric bed counts — only Availability status (Available / Not Available)
// 5 Emergency categories: Chest Pain, Stroke, Bleeding, Breathing, Not Sure / Other

export type EmergencyCategoryType = 
  | "Chest Pain" 
  | "Stroke Symptoms" 
  | "Serious Bleeding" 
  | "Severe Breathing" 
  | "Not Sure / Other Emergency";

export interface Hospital {
  id: string;
  name: string;
  shortName: string;
  address: string;
  district: string;
  landmark: string;
  distanceKm: number;
  etaMinutes: string;
  emergencyPhone: string;
  status: "accepting" | "limited" | "divert";
  statusReason?: string;
  level: "Level 1 Apex Emergency & Trauma" | "Tertiary Multi-Speciality Emergency" | "Major Emergency Centre";
  // Patient-facing availability: ONLY Available / Not Available (No numbers!)
  availability: {
    emergencyBeds: "Available" | "Not Available";
    icuBeds: "Available" | "Not Available";
    ventilators: "Available" | "Not Available";
    oxygenSupport: "Available" | "Not Available";
    bloodBank: "Available" | "Not Available";
    cardiacCathLab: "Available" | "Not Available";
    strokeCTUnit: "Available" | "Not Available";
    traumaBay: "Available" | "Not Available";
  };
  supportedCategories: EmergencyCategoryType[];
  lastUpdated: string;
}

export interface EmergencyAlert {
  id: string;
  category: EmergencyCategoryType;
  customDescription?: string;
  categoryIcon: string;
  patientLocation: string;
  hospitalId: string;
  hospitalName: string;
  hospitalPhone: string;
  hospitalAddress: string;
  status: "REQUEST_RECEIVED" | "HOSPITAL_PREPARING" | "READY_FOR_ARRIVAL" | "ARRIVED" | "COMPLETED";
  statusText: string;
  createdAt: string;
  etaMinutes: string;
  preparationUpdates: {
    title: string;
    status: "Completed" | "In Progress" | "Pending";
    time: string;
  }[];
}

export const GOLDENHOUR_HOSPITALS: Hospital[] = [
  {
    id: "hosp-aiims-bbsr",
    name: "AIIMS Bhubaneswar — Apex Trauma & Emergency Centre",
    shortName: "AIIMS Bhubaneswar",
    address: "NH-16, Sijua, Patrapada, Bhubaneswar, Odisha 751019",
    district: "Bhubaneswar Urban",
    landmark: "Near Patrapada Flyover / Gate 3",
    distanceKm: 3.4,
    etaMinutes: "8 - 11 mins",
    emergencyPhone: "0674-2476789",
    status: "accepting",
    level: "Level 1 Apex Emergency & Trauma",
    availability: {
      emergencyBeds: "Available",
      icuBeds: "Available",
      ventilators: "Available",
      oxygenSupport: "Available",
      bloodBank: "Available",
      cardiacCathLab: "Available",
      strokeCTUnit: "Available",
      traumaBay: "Available",
    },
    supportedCategories: ["Chest Pain", "Stroke Symptoms", "Serious Bleeding", "Severe Breathing", "Not Sure / Other Emergency"],
    lastUpdated: "Recently updated",
  },
  {
    id: "hosp-kims-bbsr",
    name: "KIMS Super Speciality Hospital — Emergency Department",
    shortName: "KIMS Emergency",
    address: "Kushabhadra Campus 5, KIIT University, Patia, Bhubaneswar 751024",
    district: "Bhubaneswar North",
    landmark: "KIIT Square / Big Bazaar Patia Road",
    distanceKm: 5.1,
    etaMinutes: "12 - 15 mins",
    emergencyPhone: "0674-7105300",
    status: "accepting",
    level: "Tertiary Multi-Speciality Emergency",
    availability: {
      emergencyBeds: "Available",
      icuBeds: "Available",
      ventilators: "Available",
      oxygenSupport: "Available",
      bloodBank: "Available",
      cardiacCathLab: "Available",
      strokeCTUnit: "Available",
      traumaBay: "Available",
    },
    supportedCategories: ["Chest Pain", "Stroke Symptoms", "Serious Bleeding", "Severe Breathing", "Not Sure / Other Emergency"],
    lastUpdated: "Recently updated",
  },
  {
    id: "hosp-sum-medicare",
    name: "SUM Ultimate Medicare — Acute Emergency Care",
    shortName: "SUM Ultimate",
    address: "K-8, Kalinga Nagar, Ghatikia, Bhubaneswar 751003",
    district: "Bhubaneswar West",
    landmark: "Opposite CET Campus, Ghatikia",
    distanceKm: 6.8,
    etaMinutes: "14 - 18 mins",
    emergencyPhone: "0674-3500500",
    status: "accepting",
    level: "Tertiary Multi-Speciality Emergency",
    availability: {
      emergencyBeds: "Available",
      icuBeds: "Available",
      ventilators: "Available",
      oxygenSupport: "Available",
      bloodBank: "Available",
      cardiacCathLab: "Not Available", // Temporarily maintenance
      strokeCTUnit: "Available",
      traumaBay: "Available",
    },
    supportedCategories: ["Stroke Symptoms", "Serious Bleeding", "Severe Breathing", "Not Sure / Other Emergency"],
    lastUpdated: "Recently updated",
  },
  {
    id: "hosp-apollo-bbsr",
    name: "Apollo Hospitals Bhubaneswar — Emergency Resuscitation Unit",
    shortName: "Apollo Bhubaneswar",
    address: "Plot 251, Sainik School Rd, Unit 15, Bhubaneswar 751005",
    district: "Bhubaneswar Central",
    landmark: "Near Sainik School / Doordarshan Kendra",
    distanceKm: 8.2,
    etaMinutes: "18 - 22 mins",
    emergencyPhone: "0674-6661066",
    status: "accepting",
    level: "Tertiary Multi-Speciality Emergency",
    availability: {
      emergencyBeds: "Available",
      icuBeds: "Available",
      ventilators: "Available",
      oxygenSupport: "Available",
      bloodBank: "Available",
      cardiacCathLab: "Available",
      strokeCTUnit: "Available",
      traumaBay: "Available",
    },
    supportedCategories: ["Chest Pain", "Stroke Symptoms", "Serious Bleeding", "Severe Breathing", "Not Sure / Other Emergency"],
    lastUpdated: "Recently updated",
  },
];

export const INITIAL_ALERTS: EmergencyAlert[] = [
  {
    id: "GH-2026-X84",
    category: "Chest Pain",
    categoryIcon: "🫀",
    patientLocation: "Patia Chowk, Near KIIT Square, Bhubaneswar",
    hospitalId: "hosp-aiims-bbsr",
    hospitalName: "AIIMS Bhubaneswar — Apex Trauma Centre",
    hospitalPhone: "0674-2476789",
    hospitalAddress: "NH-16, Sijua, Patrapada, Bhubaneswar",
    status: "HOSPITAL_PREPARING",
    statusText: "Hospital Notified • Emergency Team is Preparing",
    createdAt: "10 mins ago",
    etaMinutes: "8 - 11 mins",
    preparationUpdates: [
      {
        title: "Emergency department received your pre-arrival request",
        status: "Completed",
        time: "Just now",
      },
      {
        title: "Emergency doctor & nursing team allocated for your arrival",
        status: "Completed",
        time: "1 min ago",
      },
      {
        title: "Resuscitation bay & monitoring equipment placed on standby",
        status: "Completed",
        time: "1 min ago",
      },
      {
        title: "Ambulance receiving ramp cleared for direct reception",
        status: "In Progress",
        time: "Now",
      },
    ],
  },
  {
    id: "GH-2026-NS42",
    category: "Not Sure / Other Emergency",
    customDescription: "Severe acute abdominal pain with sudden high fever and vomiting for 2 hours.",
    categoryIcon: "❓",
    patientLocation: "Khandagiri Square, NH-16, Bhubaneswar",
    hospitalId: "hosp-kims-bbsr",
    hospitalName: "KIMS Super Speciality Hospital",
    hospitalPhone: "0674-7105300",
    hospitalAddress: "Campus 5, KIIT University, Patia, Bhubaneswar",
    status: "HOSPITAL_PREPARING",
    statusText: "Hospital Notified • Triage Assessment Team Ready",
    createdAt: "5 mins ago",
    etaMinutes: "12 - 15 mins",
    preparationUpdates: [
      {
        title: "Emergency pre-arrival notification received with your symptoms description",
        status: "Completed",
        time: "4 mins ago",
      },
      {
        title: "General emergency triage team alerted for rapid bedside assessment",
        status: "Completed",
        time: "2 mins ago",
      },
      {
        title: "Acute medical receiving bay allocated",
        status: "In Progress",
        time: "Now",
      },
    ],
  },
];
