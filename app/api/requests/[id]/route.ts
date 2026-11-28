import { NextRequest, NextResponse } from "next/server";
import { getPatientRequestStatus } from "@/lib/services/requestService";
import { checkRateLimit, RATE_LIMITS } from "@/lib/security/rateLimiter";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const requestId = id.trim().toUpperCase();

    // 1. Rate limiting on status polling
    const ip = req.headers.get("x-forwarded-for") || "client";
    const rateCheck = checkRateLimit(`status-poll:${ip}`, RATE_LIMITS.STATUS_POLLING);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, error: "Status polling frequency exceeded limit. Please slow down polling." },
        { status: 429 }
      );
    }

    // 2. Extract Authorization Token
    // Priority: 'x-request-token' header -> Bearer auth -> '?token=' query parameter
    const headerToken = req.headers.get("x-request-token");
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
    const urlToken = req.nextUrl.searchParams.get("token");

    const providedToken = headerToken || bearerToken || urlToken || "";

    if (!providedToken) {
      return NextResponse.json(
        {
          success: false,
          error: "Authorization token required to access emergency request details. Please provide 'x-request-token' header or '?token=' query parameter.",
          code: "MISSING_TOKEN",
        },
        { status: 401 }
      );
    }

    // 3. Service Lookup with Timing-Safe Verification
    const result = getPatientRequestStatus(requestId, providedToken);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json(
      { success: true, data: result.status },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Unhandled error in GET /api/requests/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve emergency request status." },
      { status: 500 }
    );
  }
}
