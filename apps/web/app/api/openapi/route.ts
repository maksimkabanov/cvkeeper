import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "swagger.json");

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({
        openapi: "3.0.0",
        info: { title: "ResumePDF API", version: "1.0.0" },
      });
    }

    const fileContent = fs.readFileSync(filePath, "utf8");
    return NextResponse.json(JSON.parse(fileContent));
  } catch (error) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
