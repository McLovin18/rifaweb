import { NextResponse, NextRequest } from "next/server";
import admin, { adminAuth } from "../../../lib/firebase-admin";

export async function GET() {
  try {
    const firestore = admin.firestore();

    // Obtener todas las compras
    const comprasSnapshot = await firestore.collection("compras").orderBy("createdAt", "desc").get();

    // Obtener todos los usuarios para mapear datos
    const listUsersResult = await adminAuth.listUsers();
    const usersMap = new Map(listUsersResult.users.map(u => [u.uid, u]));

    const compras = await Promise.all(
      comprasSnapshot.docs.map(async (doc) => {
        const data = doc.data();
        const participanteId = data.participanteId as string | undefined;
        
        let userData = null;
        if (participanteId) {
          userData = usersMap.get(participanteId);
        }

        return {
          id: doc.id,
          folio: data.folio || `RIFA-${doc.id}`,
          fecha: data.createdAt?.toDate?.().toISOString().split('T')[0] || new Date().toISOString().split('T')[0],
          total: data.total || 0,
          estado: data.estado || "pendiente",
          boletos: data.boletos || [],
          userId: participanteId,
          clienteNombre: userData?.displayName || data.participanteNombre || (participanteId ? usersMap.get(participanteId)?.displayName : "Invitado"),
          clienteEmail: userData?.email || data.participanteEmail || (participanteId ? usersMap.get(participanteId)?.email : "-"),
          clienteTelefono: data.telefono || userData?.phoneNumber || "-",
        };
      })
    );

    return NextResponse.json({ compras });
  } catch (e) {
    console.error("[api/admin/compras] Error:", e);
    return NextResponse.json({ error: "Error al obtener compras" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { compraId, estado } = body;

    if (!compraId || !estado) {
      return NextResponse.json({ error: "Faltan parámetros" }, { status: 400 });
    }

    const firestore = admin.firestore();
    
    // Obtener la compra
    const compraDoc = await firestore.collection("compras").doc(compraId).get();
    if (!compraDoc.exists) {
      return NextResponse.json({ error: "Compra no encontrada" }, { status: 404 });
    }

    const compraData = compraDoc.data();
    if (!compraData) {
      return NextResponse.json({ error: "Compra no encontrada" }, { status: 404 });
    }

    // Actualizar estado de la compra
    await firestore.collection("compras").doc(compraId).update({ estado });

    // Si se aprueba, actualizar boletos como vendidos
    if (estado === "aprobada" && compraData.boletos && compraData.rifaId) {
      // Primero, obtener los documentos de boletos que corresponden a estos números y rifa
      const boletosSnapshot = await firestore
        .collection("boletos")
        .where("rifaId", "==", compraData.rifaId)
        .where("numero", "in", compraData.boletos)
        .get();

      const batch = firestore.batch();
      boletosSnapshot.forEach((boletoDoc) => {
        batch.update(boletoDoc.ref, {
          estado: "vendido",
          participanteId: compraData.participanteId,
          participanteNombre: compraData.participanteNombre,
          fechaVenta: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
      await batch.commit();

      // Actualizar estadísticas del participante SOLO si no se actualizaron al crear la compra
      if (compraData.participanteId && !compraData.statsUpdated) {
        const participanteRef = firestore.collection("participantes").doc(compraData.participanteId);
        const participanteDoc = await participanteRef.get();
        
        if (participanteDoc.exists) {
          const pData = participanteDoc.data();
          await participanteRef.update({
            totalBoletosComprados: (pData?.totalBoletosComprados || 0) + compraData.boletos.length,
            totalGastado: (pData?.totalGastado || 0) + (compraData.total || 0),
            totalOrdenes: (pData?.totalOrdenes || 0) + 1,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        } else {
          await participanteRef.set({
            uid: compraData.participanteId,
            nombre: compraData.participanteNombre,
            email: compraData.participanteEmail,
            totalBoletosComprados: compraData.boletos.length,
            totalGastado: compraData.total || 0,
            totalOrdenes: 1,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        }
        
        // Marcar la compra como que sus stats ya se actualizaron
        await firestore.collection("compras").doc(compraId).update({
          statsUpdated: true,
        });
      }
    }

    // Si se rechaza, liberar boletos
    if (estado === "rechazada" && compraData.boletos && compraData.rifaId) {
      const boletosSnapshot = await firestore
        .collection("boletos")
        .where("rifaId", "==", compraData.rifaId)
        .where("numero", "in", compraData.boletos)
        .get();

      const batch = firestore.batch();
      boletosSnapshot.forEach((boletoDoc) => {
        batch.update(boletoDoc.ref, {
          estado: "disponible",
          participanteId: null,
          participanteNombre: null,
          compraId: null,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
      await batch.commit();
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    const errorMsg = e instanceof Error ? e.message : String(e);
    console.error("[api/admin/compras] Error:", errorMsg);
    return NextResponse.json({ error: "Error al actualizar compra", details: errorMsg }, { status: 500 });
  }
}
