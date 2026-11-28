import { NextResponse } from "next/server";
import { db } from "@/lib/database/db";

export async function GET() {
  const hospitalCount = db.getAllHospitals().length;
  const requestCount = db.getAllRequests().length;

  return NextResponse.json({
    status: "HEALTHY",
    timestamp: new Date().toISOString(),
    service: "GoldenHour Emergency Coordination Engine",
    version: "1.0.0",
    environment: process.env.NODE_ENV || "development",
    stats: {
      activeHospitals: hospitalCount,
      activeRequests: requestCount,
    },
    boundaries: {
      isAmbulanceService: false,
      isDiagnosticSystem: false,
      isCoordinationLayer: true,
    },
  });
}
