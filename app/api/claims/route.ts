import { NextRequest, NextResponse } from "next/server";
import { authenticateHospitalRequest } from "@/lib/auth/hospitalAuth";
import { db } from "@/lib/database/db";
import { recordAuditEvent } from "@/lib/audit/auditLogger";

export async function POST(req: NextRequest) {
  try {
    const auth = authenticateHospitalRequest(req.headers);
    if (!auth.authenticated || !auth.identity) {
      return NextResponse.json(
        { success: false, error: auth.error || "Hospital staff authentication required." },
        { status: 401 }
      );
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ success: false, error: "Invalid JSON." }, { status: 400 });
    }

    const taskId = String(body.taskId || "").trim();
    if (!taskId) {
      return NextResponse.json({ success: false, error: "taskId is required." }, { status: 400 });
    }

    // Atomic claim execution
    const result = await db.withLock(async () => {
      const task = db.getTaskById(taskId);
      if (!task || task.hospitalId !== auth.identity!.hospitalId) {
        return { success: false, code: "TASK_NOT_FOUND", message: "Task not found for your hospital.", status: 404 };
      }

      if (task.status !== "pending") {
        return {
          success: false,
          code: "ALREADY_CLAIMED",
          message: `Task is already claimed by ${task.claimedBy || "another team member"}.`,
          status: 409,
        };
      }

      task.status = "claimed";
      task.claimedBy = auth.identity!.staffId;
      task.claimedAt = new Date().toISOString();
      db.saveTask(task);

      recordAuditEvent({
        eventType: "TASK_CLAIMED",
        actorType: "hospital_staff",
        actorId: auth.identity!.staffId,
        requestId: task.requestId,
        hospitalId: auth.identity!.hospitalId,
        outcome: "success",
        details: { taskId: task.id, title: task.title },
      });

      return {
        success: true,
        code: "CLAIMED",
        message: `Task '${task.title}' claimed successfully.`,
        data: task,
        status: 200,
      };
    });

    return NextResponse.json(
      { success: result.success, code: result.code, message: result.message, data: result.data },
      { status: result.status }
    );
  } catch (error: any) {
    console.error("Error in POST /api/claims:", error);
    return NextResponse.json({ success: false, error: "Failed to claim task." }, { status: 500 });
  }
}
