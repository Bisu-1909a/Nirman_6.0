import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { recordAuditEvent } from "@/lib/audit/auditLogger";

/**
 * PRD Section 4.4 Engine Tick:
 * Periodic background maintenance.
 * - Expires stale hospital offers.
 * - Escalates overdue preparation tasks.
 */
export async function POST(req: NextRequest) {
  try {
    const now = Date.now();
    let expiredOffersCount = 0;
    let escalatedTasksCount = 0;

    await db.withLock(async () => {
      // 1. Expire stale pending offers
      const allRequests = db.getAllRequests();
      for (const req of allRequests) {
        const offers = db.getOffersByRequestId(req.id);
        for (const offer of offers) {
          if (offer.status === "pending" && new Date(offer.expiresAt).getTime() < now) {
            offer.status = "expired";
            db.saveOffer(offer);
            expiredOffersCount++;

            recordAuditEvent({
              eventType: "OFFER_EXPIRED",
              actorType: "system",
              requestId: req.id,
              hospitalId: offer.hospitalId,
              outcome: "failure",
              details: { offerId: offer.id },
            });
          }
        }

        // If all offers expired and not confirmed, mark request as expired
        if (req.status === "offers_dispatched") {
          const activeOffers = db.getOffersByRequestId(req.id);
          const hasPending = activeOffers.some((o) => o.status === "pending");
          if (!hasPending) {
            req.status = "expired";
            db.saveRequest(req);
          }
        }
      }

      // 2. Escalate overdue tasks
      for (const req of allRequests) {
        const tasks = db.getTasksByRequestId(req.id);
        for (const task of tasks) {
          if (task.status === "pending" && !task.escalatedAt && new Date(task.deadlineAt).getTime() < now) {
            task.escalatedAt = new Date().toISOString();
            db.saveTask(task);
            escalatedTasksCount++;

            recordAuditEvent({
              eventType: "TASK_ESCALATED",
              actorType: "system",
              requestId: req.id,
              hospitalId: task.hospitalId,
              outcome: "escalated",
              details: { taskId: task.id, title: task.title },
            });
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      expiredOffersCount,
      escalatedTasksCount,
    });
  } catch (error: any) {
    console.error("Error in POST /api/engine/tick:", error);
    return NextResponse.json({ success: false, error: "Engine tick failed." }, { status: 500 });
  }
}
