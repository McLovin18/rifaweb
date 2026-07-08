import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "../../../lib/firebase-admin";

export async function POST(req: NextRequest) {
  try {
    const { email, password, displayName } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email y password son requeridos" }, { status: 400 });
    }

    const userRecord = await adminAuth.createUser({
      email: email.trim().toLowerCase(),
      password: password,
      displayName: displayName?.trim() || undefined,
      emailVerified: false,
    });

    console.log(`[create-account] ✅ ${userRecord.email} (demo mode)`);

    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
      email: userRecord.email,
    });
  } catch (err: any) {
    console.error("[create-account] Error:", err);

    if (err.code === "auth/email-already-exists") {
      return NextResponse.json({ error: "Email ya registrado" }, { status: 400 });
    }
    if (err.code === "auth/invalid-password") {
      return NextResponse.json({ error: "Contraseña muy corta" }, { status: 400 });
    }

    return NextResponse.json(
      { error: err.message || "Error al crear cuenta" },
      { status: 500 }
    );
  }
}
