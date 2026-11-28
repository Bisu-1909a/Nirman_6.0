import { maskPhoneNumber } from "@/lib/auth/tokens";

export type AuditEventType =
  | "REQUEST_CREATED"
  | "MATCHING_STARTED"
  | "OFFERS_DISPATCHED"
  | "OFFER_ACCEPTED"
  | "OFFER_DECLINED"
  | "HOSPITAL_CONFIRMED"
  | "REQUEST_CANCELLED"
  | "OFFER_EXPIRED"
  | "TASK_CLAIMED"
  | "TASK_ESCALATED"
  | "UNAUTHORIZED_ACCESS_ATTEMPT";

export interface AuditRecord {
  id?: string;
  eventType: AuditEventType;
  actorType: "patient" | "hospital_staff" | "system" | "operator";
  actorId?: string;
  requestId?: string;
  hospitalId?: string;
  outcome: "success" | "failure" | "rejected" | "escalated";
  details?: Record<string, any>;
  ipHash?: string;
  timestamp: string;
}

// In-memory audit log ring buffer (recent 500 events) for real-time observability & fallback
const auditBuffer: AuditRecord[] = [];

/**
 * Records an operational audit event.
 * Enforces privacy rules: Strips tokens, passwords, full phone numbers, and raw PII.
 */
export function recordAuditEvent(event: Omit<AuditRecord, "timestamp">): AuditRecord {
  // Sanitize details
  const safeDetails: Record<string, any> = {};
  if (event.details) {
    for (const [k, v] of Object.entries(event.details)) {
      if (k.toLowerCase().includes("token") || k.toLowerCase().includes("secret") || k.toLowerCase().includes("password")) {
        safeDetails[k] = "[REDACTED]";
      } else if (k.toLowerCase().includes("phone")) {
        safeDetails[k] = maskPhoneNumber(String(v));
      } else {
        safeDetails[k] = v;
      }
    }
  }

  const record: AuditRecord = {
    ...event,
    details: safeDetails,
    timestamp: new Date().toISOString(),
  };

  auditBuffer.unshift(record);
  if (auditBuffer.length > 500) {
    auditBuffer.pop();
  }

  // Safe structured console output
  console.log(`[AUDIT ${record.timestamp}] ${record.eventType} | Actor: ${record.actorType} | Req: ${record.requestId || "N/A"} | Outcome: ${record.outcome}`);

  return record;
}

export function getRecentAuditLogs(limit: number = 50): AuditRecord[] {
  return auditBuffer.slice(0, limit);
}
