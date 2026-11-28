import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "goldenhour-project.zip");
    if (!fs.existsSync(filePath)) {
      return new NextResponse("Zip file not found", { status: 404 });
    }

    const fileBuffer = fs.readFileSync(filePath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="goldenhour-project.zip"',
        "Content-Length": fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    return new NextResponse("Error serving zip file", { status: 500 });
  }
}
