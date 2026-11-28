import { NextRequest, NextResponse } from "next/server";
import { authenticateHospitalRequest } from "@/lib/auth/hospitalAuth";
import { getOffersForHospital } from "@/lib/services/offerService";

export async function GET(req: NextRequest) {
  try {
    const auth = authenticateHospitalRequest(req.headers);
    if (!auth.authenticated || !auth.identity) {
      return NextResponse.json(
        { success: false, error: auth.error || "Hospital authentication required." },
        { status: 401 }
      );
    }

    const offers = getOffersForHospital(auth.identity.hospitalId);
    return NextResponse.json({
      success: true,
      hospitalId: auth.identity.hospitalId,
      count: offers.length,
      data: offers,
    });
  } catch (error: any) {
    console.error("Error in GET /api/offers:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve hospital emergency offers." },
      { status: 500 }
    );
  }
}
