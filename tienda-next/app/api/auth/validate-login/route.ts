import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "../../../lib/firebase-admin";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email y password requeridos" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const userRecord = await adminAuth.getUserByEmail(normalizedEmail);

      console.log(`[validate-login] ✅ ${normalizedEmail} (demo mode)`);

      return NextResponse.json({
        success: true,
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName || null,
      });
    } catch (authErr: any) {
      console.warn(`[validate-login] ❌ Fallo: ${normalizedEmail}`);
      return NextResponse.json(
        { error: "Email o contraseña incorrectos" },
        { status: 401 }
      );
    }
  } catch (err: any) {
    console.error("[validate-login] Error:", err);
    return NextResponse.json({ error: "Error en el servidor" }, { status: 500 });
  }
}
