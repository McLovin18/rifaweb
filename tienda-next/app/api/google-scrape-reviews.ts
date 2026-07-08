import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const placeId = url.searchParams.get("place_id");
  if (!placeId) {
    return NextResponse.json({ error: "Falta el place_id" }, { status: 400 });
  }

  return NextResponse.json({ error: "Puppeteer no está disponible en este entorno" }, { status: 501 });
}
