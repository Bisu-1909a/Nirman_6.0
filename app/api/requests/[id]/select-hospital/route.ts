import { NextRequest, NextResponse } from "next/server";
import { confirmHospitalSelectionByPatient } from "@/lib/services/requestService";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const requestId = id.trim().toUpperCase();

    const headerToken = req.headers.get("x-request-token");
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ success: false, error: "Invalid JSON body." }, { status: 400 });
    }

    const hospitalId = String(body.hospitalId || "").trim();
    const providedToken = headerToken || bearerToken || body.token || "";

    if (!hospitalId) {
      return NextResponse.json({ success: false, error: "hospitalId is required." }, { status: 400 });
    }

    if (!providedToken) {
      return NextResponse.json({ success: false, error: "Authorization token required." }, { status: 401 });
    }

    const result = await confirmHospitalSelectionByPatient(requestId, hospitalId, providedToken);
    return NextResponse.json(
      { success: result.success, message: result.message },
      { status: result.statusCode }
    );
  } catch (error: any) {
    console.error("Error in POST /api/requests/[id]/select-hospital:", error);
    return NextResponse.json(
      { success: false, error: "Failed to confirm hospital selection." },
      { status: 500 }
    );
  }
}
