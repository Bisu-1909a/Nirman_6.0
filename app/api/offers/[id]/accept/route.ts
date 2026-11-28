import { NextRequest, NextResponse } from "next/server";
import { authenticateHospitalRequest } from "@/lib/auth/hospitalAuth";
import { acceptOfferAtomically } from "@/lib/services/offerService";
import { checkRateLimit, RATE_LIMITS } from "@/lib/security/rateLimiter";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const offerId = id.trim();

    // 1. Hospital Authentication
    const auth = authenticateHospitalRequest(req.headers);
    if (!auth.authenticated || !auth.identity) {
      return NextResponse.json(
        { success: false, error: auth.error || "Hospital staff authentication required." },
        { status: 401 }
      );
    }

    // 2. Rate Limiting on hospital actions
    const rateCheck = checkRateLimit(`hosp-act:${auth.identity.hospitalId}`, RATE_LIMITS.HOSPITAL_ACTIONS);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, error: "Action rate limit exceeded." },
        { status: 429 }
      );
    }

    // 3. Atomic Acceptance (Requirement #8)
    const result = await acceptOfferAtomically(
      offerId,
      auth.identity.hospitalId,
      auth.identity.staffId
    );

    if (!result.success) {
      const statusMap: Record<string, number> = {
        OFFER_NOT_FOUND: 404,
        OFFER_ALREADY_RESOLVED: 409,
        OFFER_EXPIRED: 410,
        ACCEPTED_ELSEWHERE: 409,
        REQUEST_CANCELLED: 410,
        SYSTEM_ERROR: 500,
      };
      const statusCode = statusMap[result.code] || 400;

      return NextResponse.json(
        {
          success: false,
          code: result.code,
          message: result.message,
        },
        { status: statusCode }
      );
    }

    return NextResponse.json({
      success: true,
      code: result.code,
      message: result.message,
      data: {
        requestId: result.requestId,
        hospitalId: result.hospitalId,
        confirmedAt: result.confirmedAt,
        // Revealed ONLY upon confirmed acceptance!
        unmaskedPatientPhone: result.unmaskedPatientPhone || "Not Provided",
      },
    });
  } catch (error: any) {
    console.error("Unhandled error in POST /api/offers/[id]/accept:", error);
    return NextResponse.json(
      { success: false, error: "Failed to confirm emergency offer." },
      { status: 500 }
    );
  }
}
