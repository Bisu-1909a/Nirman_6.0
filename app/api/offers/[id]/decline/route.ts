import { NextRequest, NextResponse } from "next/server";
import { authenticateHospitalRequest } from "@/lib/auth/hospitalAuth";
import { declineOffer } from "@/lib/services/offerService";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const offerId = id.trim();

    const auth = authenticateHospitalRequest(req.headers);
    if (!auth.authenticated || !auth.identity) {
      return NextResponse.json(
        { success: false, error: auth.error || "Hospital staff authentication required." },
        { status: 401 }
      );
    }

    let reason = "Temporarily at capacity";
    try {
      const body = await req.json();
      if (body?.reason) reason = body.reason;
    } catch {
      // Body may be empty
    }

    const result = await declineOffer(
      offerId,
      auth.identity.hospitalId,
      reason,
      auth.identity.staffId
    );

    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.success ? 200 : 400 }
    );
  } catch (error: any) {
    console.error("Unhandled error in POST /api/offers/[id]/decline:", error);
    return NextResponse.json(
      { success: false, error: "Failed to decline offer." },
      { status: 500 }
    );
  }
}
