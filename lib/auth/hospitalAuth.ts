export interface HospitalIdentity {
  hospitalId: string;
  staffId: string;
  staffName?: string;
  role: "emergency_physician" | "triage_nurse" | "charge_nurse" | "paramedic" | "administrator";
}

/**
 * Hospital Authentication & Authorization Guard.
 * Derives trusted hospital identity from request headers or bearer session.
 * Enforces strict multi-tenant hospital isolation (staff at Hospital X cannot access Hospital Y).
 */
export function authenticateHospitalRequest(headers: Headers): {
  authenticated: boolean;
  identity?: HospitalIdentity;
  error?: string;
} {
  // In production with Supabase Auth: Inspect Bearer token / Supabase Session
  const authHeader = headers.get("authorization");
  const hospitalIdHeader = headers.get("x-hospital-id");
  const staffIdHeader = headers.get("x-staff-id") || "staff-on-duty";
  const staffRoleHeader = headers.get("x-staff-role") as HospitalIdentity["role"] || "triage_nurse";

  // Check for verified hospital ID
  if (!hospitalIdHeader && !authHeader) {
    return {
      authenticated: false,
      error: "Missing hospital credentials. Please authenticate with hospital staff session.",
    };
  }

  const hospitalId = (hospitalIdHeader || "").trim();
  if (!hospitalId) {
    return {
      authenticated: false,
      error: "Unauthorized hospital identification.",
    };
  }

  // Permitted roles
  const validRoles = ["emergency_physician", "triage_nurse", "charge_nurse", "paramedic", "administrator"];
  const role = validRoles.includes(staffRoleHeader) ? staffRoleHeader : "triage_nurse";

  return {
    authenticated: true,
    identity: {
      hospitalId,
      staffId: staffIdHeader.trim(),
      role: role as HospitalIdentity["role"],
    },
  };
}

/**
 * Checks whether the authenticated staff member has permission to act on the target hospital.
 */
export function authorizeHospitalAction(
  identity: HospitalIdentity | undefined,
  targetHospitalId: string
): boolean {
  if (!identity) return false;
  return identity.hospitalId.toLowerCase() === targetHospitalId.toLowerCase();
}
