import { NextResponse } from "next/server";
import admin from "../../../lib/firebase-admin";

export async function GET() {
  try {
    const firestore = admin.firestore();

    // Obtener rifas finalizadas
    const rifasSnapshot = await firestore
      .collection("rifas")
      .where("estado", "==", "finalizada")
      .orderBy("createdAt", "desc")
      .get();

    const ganadores = [];

    for (const rifaDoc of rifasSnapshot.docs) {
      const rifaData = rifaDoc.data();

      // Obtener información del boleto ganador
      let participanteNombre = "Anónimo";
      let participanteEmail = "-";
      let telefono = "-";

      if (rifaData.boletoGanadorId) {
        try {
          const boletoDoc = await firestore.collection("boletos").doc(rifaData.boletoGanadorId).get();
          if (boletoDoc.exists) {
            const boletoData: any = boletoDoc.data();
            if (boletoData) {
              participanteNombre = boletoData.participanteNombre || "Anónimo";

              // Obtener información del usuario de Firebase Auth
              if (boletoData.participanteId) {
                try {
                  const userRecord = await admin.auth().getUser(boletoData.participanteId);
                  participanteEmail = userRecord.email || "-";
                  telefono = userRecord.phoneNumber || "-";
                } catch (e) {
                  // Si no se puede obtener el usuario, seguimos con los datos que tenemos
                }
              }
            }
          }
        } catch (e) {
          // Si hay error al obtener el boleto, seguimos con valores por defecto
        }
      } else if (rifaData.numeroGanador && rifaData.uidGanador) {
        // Si tenemos uid del ganador pero no boletoId, intentamos obtenerlo por uid
        try {
          const userRecord = await admin.auth().getUser(rifaData.uidGanador);
          participanteNombre = userRecord.displayName || "Anónimo";
          participanteEmail = userRecord.email || "-";
          telefono = userRecord.phoneNumber || "-";
        } catch (e) {
          // Si no se puede obtener el usuario, seguimos con valores por defecto
        }
      }

      ganadores.push({
        rifa: {
          id: rifaDoc.id,
          ...rifaData,
        },
        participanteNombre,
        participanteEmail,
        telefono,
      });
    }

    return NextResponse.json({ ganadores });
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("[api/rifas/finalizadas] Error:", errorMsg);
    return NextResponse.json({ error: "Error al obtener ganadores", details: errorMsg }, { status: 500 });
  }
}
