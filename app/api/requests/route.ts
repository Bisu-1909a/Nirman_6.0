import { NextRequest, NextResponse } from "next/server";
import { createEmergencyRequest } from "@/lib/services/requestService";
import { checkRateLimit, RATE_LIMITS } from "@/lib/security/rateLimiter";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    // 1. Rate Limiting Check
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "anonymous-client";
    const ipHash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
    
    const rateCheck = checkRateLimit(`req-create:${ipHash}`, RATE_LIMITS.REQUEST_CREATION);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many emergency requests submitted from this network. Please call 112 directly if urgent.",
          code: "RATE_LIMIT_EXCEEDED",
        },
        { status: 429 }
      );
    }

    // 2. Parse JSON
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    // 3. Create Request
    const result = await createEmergencyRequest(body, ipHash);
    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Validation failed.",
          errors: result.errors,
        },
        { status: 422 }
      );
    }

    // 4. Return Created Response (Access token returned ONLY ONCE here)
    return NextResponse.json(
      {
        success: true,
        data: {
          requestId: result.requestId,
          accessToken: result.accessToken,
          status: result.status,
          statusText: result.statusText,
          initialEtaMinutes: result.initialEtaMinutes,
          matchedHospitalsCount: result.matchedHospitalsCount,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Unhandled error in POST /api/requests:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred while processing emergency request." },
      { status: 500 }
    );
  }
}
