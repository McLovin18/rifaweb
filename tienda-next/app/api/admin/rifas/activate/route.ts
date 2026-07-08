import { NextRequest, NextResponse } from "next/server";
import admin from "../../../../lib/firebase-admin";

export async function POST(req: NextRequest) {
  try {
    const { rifaId } = await req.json();
    if (!rifaId) {
      return NextResponse.json({ error: "rifaId is required" }, { status: 400 });
    }

    const firestore = admin.firestore();
    const batch = firestore.batch();

    // 1. Deactivate all other rifas (except those that are already finalizada or cancelada)
    const allRifasSnapshot = await firestore.collection("rifas").get();
    allRifasSnapshot.forEach((doc) => {
      const data = doc.data();
      if (doc.id !== rifaId && data.estado === "activa") {
        batch.update(doc.ref, {
          estado: "inactiva",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    });

    // 2. Activate the selected raffle
    const rifaRef = firestore.collection("rifas").doc(rifaId);
    batch.update(rifaRef, {
      estado: "activa",
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await batch.commit();

    const updatedRifa = await rifaRef.get();
    const rifaData = updatedRifa.data();

    return NextResponse.json({
      success: true,
      rifa: { id: rifaId, ...rifaData },
    });
  } catch (e) {
    console.error("[api/admin/rifas/activate] Error:", e);
    return NextResponse.json({ error: "Error al activar la rifa" }, { status: 500 });
  }
}
