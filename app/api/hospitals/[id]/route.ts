import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const hospital = db.getHospitalById(id);

    if (!hospital) {
      return NextResponse.json(
        { success: false, error: "Hospital not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: hospital.id,
        name: hospital.name,
        shortName: hospital.shortName,
        address: hospital.address,
        district: hospital.district,
        landmark: hospital.landmark,
        distanceKm: hospital.distanceKm,
        etaMinutes: hospital.etaMinutes,
        emergencyPhone: hospital.emergencyPhone,
        status: hospital.status,
        level: hospital.level,
        availability: hospital.availability,
        supportedCategories: hospital.supportedCategories,
        lastUpdated: hospital.lastUpdated,
      },
    });
  } catch (error: any) {
    console.error("Error in GET /api/hospitals/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve hospital details." },
      { status: 500 }
    );
  }
}
