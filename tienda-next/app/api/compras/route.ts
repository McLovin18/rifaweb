import { NextRequest, NextResponse } from "next/server";
import admin, { db } from "../../lib/firebase-admin";

export async function POST(req: NextRequest) {
  console.log("[api/compras] POST request received");
  try {
    const body = await req.json();
    console.log("[api/compras] Request body:", JSON.stringify(body, null, 2));
    const { participanteId, participanteNombre, participanteEmail, rifaId, rifaNombre, boletos, total, estado } = body;

    if (!participanteId || !rifaId || !boletos || boletos.length === 0) {
      console.log("[api/compras] Missing required fields");
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }

    // Verificar que la rifa existe y está activa
    console.log("[api/compras] Checking if rifa exists:", rifaId);
    const rifaDoc = await db.collection("rifas").doc(rifaId).get();
    if (!rifaDoc.exists) {
      console.log("[api/compras] Rifa not found");
      return NextResponse.json({ error: "Rifa no encontrada" }, { status: 404 });
    }

    const rifaData = rifaDoc.data();
    console.log("[api/compras] Rifa data:", rifaData);
    if (rifaData?.estado !== "activa") {
      console.log("[api/compras] Rifa is not active");
      return NextResponse.json({ error: "La rifa no está activa" }, { status: 400 });
    }

    // Verificar que los boletos estén disponibles
    console.log("[api/compras] Checking boletos availability for numbers:", boletos);
    const boletosSnapshot = await db.collection("boletos")
      .where("rifaId", "==", rifaId)
      .where("numero", "in", boletos)
      .get();
    console.log("[api/compras] Boletos found:", boletosSnapshot.docs.length);

    if (boletosSnapshot.empty) {
      console.log("[api/compras] No boletos found");
      return NextResponse.json({ error: "Boletos no encontrados" }, { status: 404 });
    }

    // Clasificar boletos por estado
    const boletosDisponibles: number[] = [];
    const boletosNoDisponibles: number[] = [];
    boletosSnapshot.forEach((doc) => {
      const boletoData = doc.data();
      if (boletoData.estado === "disponible") {
        boletosDisponibles.push(boletoData.numero);
      } else {
        boletosNoDisponibles.push(boletoData.numero);
      }
    });

    // Si hay boletos no disponibles, informar al usuario
    if (boletosNoDisponibles.length > 0) {
      console.log("[api/compras] Some boletos are not available:", boletosNoDisponibles);
      console.log("[api/compras] Boletos still available:", boletosDisponibles);
      
      // Si NO hay boletos disponibles, retornar error
      if (boletosDisponibles.length === 0) {
        return NextResponse.json(
          { 
            error: `Todos los boletos seleccionados ya están ocupados: ${boletosNoDisponibles.join(", ")}`, 
            boletosNoDisponibles,
            boletosDisponibles: [] 
          },
          { status: 400 }
        );
      }

      // Si HAY algunos disponibles, retornar un aviso
      return NextResponse.json(
        { 
          warning: `Algunos boletos ya están ocupados: ${boletosNoDisponibles.join(", ")}. Solo podrás comprar los boletos disponibles: ${boletosDisponibles.join(", ")}.`,
          boletosNoDisponibles,
          boletosDisponibles 
        },
        { status: 206 } // Partial Content
      );
    }

    // Crear la compra
    console.log("[api/compras] Creating purchase...");
    const compraRef = await db.collection("compras").add({
      participanteId,
      participanteNombre,
      participanteEmail,
      rifaId,
      rifaNombre,
      boletos,
      total,
      estado: estado || "pendiente",
      statsUpdated: true, // Marcamos que las estadísticas ya se actualizaron al crear la compra
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    console.log("[api/compras] Purchase created with ID:", compraRef.id);

    // Reservar los boletos (cambiar estado a "reservado")
    console.log("[api/compras] Reserving boletos...");
    const batch = db.batch();
    boletosSnapshot.forEach((doc) => {
      batch.update(doc.ref, {
        estado: "reservado",
        participanteId,
        participanteNombre,
        compraId: compraRef.id,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });
    await batch.commit();
    console.log("[api/compras] Boletos reserved");

    // Actualizar estadísticas del participante
    console.log("[api/compras] Updating participant stats...");
    const participanteRef = db.collection("participantes").doc(participanteId);
    const participanteDoc = await participanteRef.get();
    const data = participanteDoc.data();
    console.log("[api/compras] Participant exists:", participanteDoc.exists);
    console.log("[api/compras] Participant data:", data);
    
    if (participanteDoc.exists && data) {
      await participanteRef.update({
        totalBoletosComprados: (data.totalBoletosComprados || 0) + boletos.length,
        totalGastado: (data.totalGastado || 0) + total,
        totalOrdenes: (data.totalOrdenes || 0) + 1,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } else {
      await participanteRef.set({
        uid: participanteId,
        nombre: participanteNombre,
        email: participanteEmail,
        totalBoletosComprados: boletos.length,
        totalGastado: total,
        totalOrdenes: 1,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
    console.log("[api/compras] Participant stats updated");

    return NextResponse.json({
      success: true,
      compraId: compraRef.id,
      message: "Compra creada exitosamente",
    });
  } catch (error: any) {
    console.error("[api/compras] Error:", error);
    console.error("[api/compras] Error stack:", error.stack);
    return NextResponse.json({ 
      error: "Error al crear la compra", 
      details: error.message,
      stack: error.stack 
    }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    console.log("[api/compras] GET request received");
    
    const searchParams = req.nextUrl.searchParams;
    const participanteId = searchParams.get("participanteId");
    console.log("[api/compras] participanteId:", participanteId);

    if (!participanteId) {
      return NextResponse.json({ error: "participanteId requerido" }, { status: 400 });
    }

    console.log("[api/compras] Querying compras collection...");
    const comprasSnapshot = await db.collection("compras")
      .where("participanteId", "==", participanteId)
      .get();
    
    console.log("[api/compras] Query completed, docs:", comprasSnapshot.docs.length);

    const compras = comprasSnapshot.docs
      .map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate?.() || data.createdAt,
        } as any;
      })
      .sort((a: any, b: any) => {
        const aTime = a.createdAt instanceof Date ? a.createdAt : new Date(0);
        const bTime = b.createdAt instanceof Date ? b.createdAt : new Date(0);
        return bTime.getTime() - aTime.getTime();
      });

    console.log("[api/compras] Returning compras:", compras.length);
    return NextResponse.json({ compras });
  } catch (error: any) {
    console.error("[api/compras] Error:", error);
    console.error("[api/compras] Error message:", error.message);
    console.error("[api/compras] Error stack:", error.stack);
    
    return NextResponse.json({ error: "Error al obtener compras", details: error.message }, { status: 500 });
  }
}
