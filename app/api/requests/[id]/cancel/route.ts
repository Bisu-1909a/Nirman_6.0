import { NextRequest, NextResponse } from "next/server";
import { cancelEmergencyRequest } from "@/lib/services/requestService";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const requestId = id.trim().toUpperCase();

    // 1. Extract Token
    const headerToken = req.headers.get("x-request-token");
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    let bodyReason = "Patient decision";
    let bodyToken = "";
    try {
      const body = await req.json();
      if (body?.token) bodyToken = body.token;
      if (body?.reason) bodyReason = body.reason;
    } catch {
      // Body may be empty
    }

    const providedToken = headerToken || bearerToken || bodyToken || "";
    if (!providedToken) {
      return NextResponse.json(
        { success: false, error: "Access token required to cancel this request." },
        { status: 401 }
      );
    }

    const result = await cancelEmergencyRequest(requestId, providedToken, bodyReason);
    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.statusCode }
    );
  } catch (error: any) {
    console.error("Unhandled error in POST /api/requests/[id]/cancel:", error);
    return NextResponse.json(
      { success: false, error: "Failed to cancel emergency request." },
      { status: 500 }
    );
  }
}
