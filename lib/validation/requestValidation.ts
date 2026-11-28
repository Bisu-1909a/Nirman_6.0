import { EmergencyCategoryType } from "@/lib/data/mockStore";

export interface EmergencyRequestInput {
  category: EmergencyCategoryType;
  customDescription?: string;
  chronicConditions?: string[];
  patientContactPhone?: string;
  patientLocationName: string;
  patientLatitude?: number;
  patientLongitude?: number;
  hospitalPreferenceId?: string;
}

export interface ValidationResult<T> {
  isValid: boolean;
  data?: T;
  errors: Record<string, string>;
}

const PERMITTED_CATEGORIES: EmergencyCategoryType[] = [
  "Chest Pain",
  "Stroke Symptoms",
  "Serious Bleeding",
  "Severe Breathing",
  "Not Sure / Other Emergency",
];

/**
 * Backend Validation for Untrusted Patient Intake Input.
 */
export function validateEmergencyRequest(input: any): ValidationResult<EmergencyRequestInput> {
  const errors: Record<string, string> = {};

  if (!input || typeof input !== "object") {
    return { isValid: false, errors: { request: "Invalid request payload. Expected JSON object." } };
  }

  // 1. Category validation
  const category = (input.category || "").trim() as EmergencyCategoryType;
  if (!category || !PERMITTED_CATEGORIES.includes(category)) {
    errors.category = `Invalid emergency category. Must be one of: ${PERMITTED_CATEGORIES.join(", ")}.`;
  }

  // 2. Custom description validation (Mandatory for "Not Sure / Other Emergency")
  let customDescription = typeof input.customDescription === "string" ? input.customDescription.trim() : "";
  if (category === "Not Sure / Other Emergency") {
    if (!customDescription) {
      errors.customDescription = "A brief description of symptoms is required when selecting 'Not Sure / Other Emergency'.";
    } else if (customDescription.length < 5) {
      errors.customDescription = "Description is too short. Please provide at least 5 characters.";
    } else if (customDescription.length > 500) {
      errors.customDescription = "Description must not exceed 500 characters.";
    }
  }

  // Sanitize script/html tags from description
  if (customDescription) {
    customDescription = customDescription.replace(/<[^>]*>?/gm, "").trim();
  }

  // 3. Location validation
  const locationName = typeof input.patientLocationName === "string" ? input.patientLocationName.trim() : "";
  if (!locationName) {
    errors.patientLocationName = "Patient location name or landmark is required.";
  } else if (locationName.length < 3) {
    errors.patientLocationName = "Location name is too short.";
  } else if (locationName.length > 200) {
    errors.patientLocationName = "Location name exceeds 200 characters limit.";
  }

  // 4. Coordinates (Optional but validated for bounds if provided)
  let lat: number | undefined = undefined;
  let lon: number | undefined = undefined;
  if (input.patientLatitude !== undefined && input.patientLatitude !== null) {
    const parsedLat = Number(input.patientLatitude);
    if (isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      errors.patientLatitude = "Latitude must be a valid number between -90 and 90.";
    } else {
      lat = parsedLat;
    }
  }

  if (input.patientLongitude !== undefined && input.patientLongitude !== null) {
    const parsedLon = Number(input.patientLongitude);
    if (isNaN(parsedLon) || parsedLon < -180 || parsedLon > 180) {
      errors.patientLongitude = "Longitude must be a valid number between -180 and 180.";
    } else {
      lon = parsedLon;
    }
  }

  // 5. Patient Phone Number (Optional for guest alert, but validated if provided)
  let phone = typeof input.patientContactPhone === "string" ? input.patientContactPhone.trim() : "";
  if (phone) {
    // Normalization: strip spaces, dashes, parentheses
    const normalizedPhone = phone.replace(/[\s\-\(\)]/g, "");
    // Check reasonable phone length (7 to 15 digits, optionally starting with +)
    const phoneRegex = /^\+?[0-9]{7,15}$/;
    if (!phoneRegex.test(normalizedPhone)) {
      errors.patientContactPhone = "Invalid phone number format. Please provide a valid 10-digit mobile number or standard phone.";
    } else {
      phone = normalizedPhone;
    }
  }

  // 6. Chronic Medical Details / Conditions (Optional list of pre-existing conditions)
  let chronicConditions: string[] = [];
  if (Array.isArray(input.chronicConditions)) {
    chronicConditions = input.chronicConditions
      .map((c: any) => String(c).replace(/<[^>]*>?/gm, "").trim())
      .filter((c: string) => c.length > 0 && c.length <= 100)
      .slice(0, 10); // Limit to top 10 conditions
  } else if (typeof input.chronicConditions === "string" && input.chronicConditions.trim()) {
    chronicConditions = input.chronicConditions
      .split(",")
      .map((c: string) => c.replace(/<[^>]*>?/gm, "").trim())
      .filter((c: string) => c.length > 0)
      .slice(0, 10);
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    errors,
    data: isValid
      ? {
          category,
          customDescription: customDescription || undefined,
          chronicConditions: chronicConditions.length > 0 ? chronicConditions : undefined,
          patientContactPhone: phone || undefined,
          patientLocationName: locationName,
          patientLatitude: lat,
          patientLongitude: lon,
          hospitalPreferenceId: input.hospitalPreferenceId ? String(input.hospitalPreferenceId).trim() : undefined,
        }
      : undefined,
  };
}
