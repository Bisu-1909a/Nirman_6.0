import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";

export async function GET(req: NextRequest) {
  try {
    const categoryFilter = req.nextUrl.searchParams.get("category");
    let hospitals = db.getAllHospitals();

    if (categoryFilter && categoryFilter !== "All") {
      hospitals = hospitals.filter((h) =>
        h.supportedCategories.includes(categoryFilter as any)
      );
    }

    // Return sanitized patient view (NO BED NUMBERS, ONLY Available / Not Available)
    const sanitized = hospitals.map((h) => ({
      id: h.id,
      name: h.name,
      shortName: h.shortName,
      address: h.address,
      district: h.district,
      landmark: h.landmark,
      distanceKm: h.distanceKm,
      etaMinutes: h.etaMinutes,
      emergencyPhone: h.emergencyPhone,
      status: h.status,
      level: h.level,
      availability: h.availability,
      supportedCategories: h.supportedCategories,
      lastUpdated: h.lastUpdated,
    }));

    return NextResponse.json({
      success: true,
      count: sanitized.length,
      data: sanitized,
    });
  } catch (error: any) {
    console.error("Error in GET /api/hospitals:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load hospital availability." },
      { status: 500 }
    );
  }
}
