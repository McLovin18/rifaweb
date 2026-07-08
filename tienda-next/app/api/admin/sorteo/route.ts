import { NextResponse, NextRequest } from "next/server";
import admin from "../../../lib/firebase-admin";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rifaIdParam = searchParams.get("rifaId");
    const firestore = admin.firestore();

    // Obtener todas las rifas
    const todasRifasSnapshot = await firestore.collection("rifas")
      .orderBy("createdAt", "desc")
      .get();
    const todasRifas = todasRifasSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Obtener la rifa (either the specified one or the active one)
    let rifaDoc;
    if (rifaIdParam) {
      rifaDoc = await firestore.collection("rifas").doc(rifaIdParam).get();
      if (!rifaDoc.exists) {
        return NextResponse.json({ error: "Rifa no encontrada", todasRifas }, { status: 404 });
      }
    } else {
      // Obtener la rifa activa
      const rifaSnapshot = await firestore.collection("rifas")
        .where("estado", "==", "activa")
        .limit(1)
        .get();
      if (rifaSnapshot.empty) {
        return NextResponse.json({ error: "No hay rifa activa", todasRifas }, { status: 404 });
      }
      rifaDoc = rifaSnapshot.docs[0];
    }
    const rifa: any = { id: rifaDoc.id, ...rifaDoc.data() };

    // Verificar si ya tiene ganador
    if (rifa.boletoGanadorId && rifa.numeroGanador !== undefined) {
      // Obtener información del boleto ganador
      const boletoGanadorDoc = await firestore.collection("boletos").doc(rifa.boletoGanadorId).get();
      if (!boletoGanadorDoc.exists) {
        return NextResponse.json({ error: "Boleto ganador no encontrado" }, { status: 404 });
      }

      const boletoGanador: any = boletoGanadorDoc.data();
      
      // Obtener información del usuario ganador
      let userData = null;
      if (boletoGanador?.participanteId) {
        try {
          userData = await admin.auth().getUser(boletoGanador.participanteId);
        } catch (e) {
          console.error("Error al obtener usuario:", e);
        }
      }

      return NextResponse.json({
        rifa,
        todasRifas,
        ganador: {
          boletoId: rifa.boletoGanadorId,
          numero: rifa.numeroGanador,
          participanteId: boletoGanador?.participanteId,
          participanteNombre: boletoGanador?.participanteNombre || userData?.displayName || "Desconocido",
          email: userData?.email || "-",
          telefono: userData?.phoneNumber || "-",
        },
        sorteoRealizado: true,
      });
    }

    // Obtener boletos vendidos de esta rifa
    const boletosVendidosSnapshot = await firestore.collection("boletos")
      .where("rifaId", "==", rifa.id)
      .where("estado", "==", "vendido")
      .get();

    const boletosVendidos = boletosVendidosSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json({
      rifa,
      todasRifas,
      boletosVendidos,
      sorteoRealizado: false,
    });
  } catch (e) {
    console.error("[api/admin/sorteo] Error:", e);
    return NextResponse.json({ error: "Error al obtener datos del sorteo" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rifaId: rifaIdParam } = body;
    const firestore = admin.firestore();

    let rifaDoc, rifaId;
    if (rifaIdParam) {
      rifaDoc = await firestore.collection("rifas").doc(rifaIdParam).get();
      if (!rifaDoc.exists) {
        return NextResponse.json({ error: "Rifa no encontrada" }, { status: 404 });
      }
      rifaId = rifaIdParam;
    } else {
      // Obtener la rifa activa
      const rifaSnapshot = await firestore.collection("rifas")
        .where("estado", "==", "activa")
        .limit(1)
        .get();

      if (rifaSnapshot.empty) {
        return NextResponse.json({ error: "No hay rifa activa" }, { status: 404 });
      }
      rifaDoc = rifaSnapshot.docs[0];
      rifaId = rifaDoc.id;
    }
    const rifaData: any = rifaDoc.data();

    // Verificar que no tenga ganador ya
    if (rifaData.boletoGanadorId) {
      return NextResponse.json({ error: "El sorteo ya fue realizado" }, { status: 400 });
    }

    // Obtener boletos vendidos de esta rifa
    const boletosVendidosSnapshot = await firestore.collection("boletos")
      .where("rifaId", "==", rifaId)
      .where("estado", "==", "vendido")
      .get();

    const boletosVendidos = boletosVendidosSnapshot.docs.map(doc => ({
      id: doc.id,
      numero: doc.data().numero,
      participanteId: doc.data().participanteId,
      participanteNombre: doc.data().participanteNombre,
    }));

    if (boletosVendidos.length === 0) {
      return NextResponse.json({ error: "No hay boletos vendidos para realizar el sorteo" }, { status: 400 });
    }

    // Seleccionar boleto ganador aleatoriamente
    const indiceGanador = Math.floor(Math.random() * boletosVendidos.length);
    const boletoGanador = boletosVendidos[indiceGanador];

    // Obtener información del usuario ganador
    let userData = null;
    if (boletoGanador.participanteId) {
      try {
        userData = await admin.auth().getUser(boletoGanador.participanteId);
      } catch (e) {
        console.error("Error al obtener usuario:", e);
      }
    }

    // Actualizar la rifa con el ganador
    await firestore.collection("rifas").doc(rifaId).update({
      estado: "finalizada",
      boletoGanadorId: boletoGanador.id,
      numeroGanador: boletoGanador.numero,
    });

    // Marcar el premio como entregado
    if (rifaData.premioId) {
      await firestore.collection("premios").doc(rifaData.premioId).update({
        estado: "entregado",
        stock: 0,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    return NextResponse.json({
      success: true,
      ganador: {
        boletoId: boletoGanador.id,
        numero: boletoGanador.numero,
        participanteId: boletoGanador.participanteId,
        participanteNombre: boletoGanador.participanteNombre || userData?.displayName || "Desconocido",
        email: userData?.email || "-",
        telefono: userData?.phoneNumber || "-",
      },
    });
  } catch (e) {
    console.error("[api/admin/sorteo] Error:", e);
    return NextResponse.json({ error: "Error al realizar el sorteo" }, { status: 500 });
  }
}
