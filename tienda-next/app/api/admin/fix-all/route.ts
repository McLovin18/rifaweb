import { NextResponse } from "next/server";
import admin from "../../../lib/firebase-admin";

export async function GET() {
  try {
    const firestore = admin.firestore();
    console.log("=== INICIANDO ARREGLO DE DATOS ===");

    // 1. OBTENER TODAS LAS COMPRAS (NO SOLO APROBADAS)
    const comprasSnapshot = await firestore.collection("compras").orderBy("createdAt", "desc").get();
    console.log(`Compras totales encontradas: ${comprasSnapshot.size}`);

    const statsPorParticipante = new Map();
    const allBoletoUpdates: any[] = [];
    const missingRifaId: string[] = [];
    const missingBoletos: string[] = [];

    // 2. PROCESAR CADA COMPRA
    for (const doc of comprasSnapshot.docs) {
      const compraData = doc.data();
      const compraId = doc.id;
      const uid = compraData.participanteId || compraData.userId;
      const estado = compraData.estado;
      
      console.log(`\n📌 Procesando compra ${compraId} [estado: ${estado}] para UID ${uid}`);
      console.log("   Compra data:", JSON.stringify(compraData, null, 2));

      if (!uid) continue;

      // CALCULAR ESTADÍSTICAS DEL PARTICIPANTE SOLO SI ESTÁ APROBADA
      if (estado === "aprobada") {
        if (!statsPorParticipante.has(uid)) {
          statsPorParticipante.set(uid, {
            totalBoletosComprados: 0,
            totalGastado: 0,
            totalOrdenes: 0,
            pedidosAprobados: 0,
            nombre: compraData.participanteNombre || compraData.clienteNombre,
            email: compraData.participanteEmail || compraData.clienteEmail,
          });
        }
        const stats = statsPorParticipante.get(uid);
        stats.totalOrdenes += 1;
        stats.pedidosAprobados += 1;
        stats.totalGastado += (compraData.total || 0);
        const boletosCompra = compraData.boletos || [];
        stats.totalBoletosComprados += boletosCompra.length;

        // 3. ACTUALIZAR BOLETOS DE ESTA COMPRA
        if (boletosCompra.length > 0) {
          if (!compraData.rifaId) {
            console.warn(`   ⚠️ Compra ${compraId} no tiene rifaId!`);
            missingRifaId.push(compraId);
            continue;
          }
          
          console.log(`   🔍 Buscando boletos ${JSON.stringify(boletosCompra)} en rifa ${compraData.rifaId}`);
          
          const boletosSnapshot = await firestore
            .collection("boletos")
            .where("rifaId", "==", compraData.rifaId)
            .where("numero", "in", boletosCompra)
            .get();
          
          console.log(`   🎯 Encontrados ${boletosSnapshot.size} boletos para esta compra`);

          if (boletosSnapshot.size < boletosCompra.length) {
            console.warn(`   ⚠️ Faltan boletos! Esperaba ${boletosCompra.length}, encontré ${boletosSnapshot.size}`);
            const foundNumbers = boletosSnapshot.docs.map(d => d.data().numero);
            const missingNumbers = boletosCompra.filter(n => !foundNumbers.includes(n));
            console.warn(`   ❌ Números faltantes: ${missingNumbers.join(", ")}`);
            missingBoletos.push(`${compraId}: ${missingNumbers.join(", ")}`);
          }

          const batch = firestore.batch();
          boletosSnapshot.forEach((boletoDoc) => {
            const boletoData = boletoDoc.data();
            console.log(`   📝 Actualizando boleto #${boletoData.numero} (id: ${boletoDoc.id}) - estado anterior: ${boletoData.estado}`);
            batch.update(boletoDoc.ref, {
              estado: "vendido",
              participanteId: uid,
              participanteNombre: compraData.participanteNombre || compraData.clienteNombre,
              compraId: compraId,
              fechaVenta: compraData.createdAt || admin.firestore.FieldValue.serverTimestamp(),
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            allBoletoUpdates.push({ boletoId: boletoDoc.id, numero: boletoData.numero });
          });
          await batch.commit();
          console.log(`   ✅ Boletos actualizados para compra ${compraId}`);
        }
      }
    }

    // 4. ACTUALIZAR DATOS DE TODOS LOS PARTICIPANTES
    console.log(`\n=== ACTUALIZANDO PARTICIPANTES ===`);
    for (const [uid, stats] of statsPorParticipante.entries()) {
      const participanteRef = firestore.collection("participantes").doc(uid);
      const participanteDoc = await participanteRef.get();
      
      if (participanteDoc.exists) {
        await participanteRef.update({
          totalBoletosComprados: stats.totalBoletosComprados,
          totalGastado: stats.totalGastado,
          totalOrdenes: stats.totalOrdenes,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      } else {
        await participanteRef.set({
          uid: uid,
          nombre: stats.nombre,
          email: stats.email,
          totalBoletosComprados: stats.totalBoletosComprados,
          totalGastado: stats.totalGastado,
          totalOrdenes: stats.totalOrdenes,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
      console.log(`   Participante ${uid} actualizado:`, stats);
    }

    console.log("\n=== RESUMEN ===");
    if (missingRifaId.length > 0) {
      console.log("⚠️ Compras sin rifaId:", missingRifaId);
    }
    if (missingBoletos.length > 0) {
      console.log("⚠️ Boletos faltantes en compras:", missingBoletos);
    }
    console.log("=== FIN DEL ARREGLO ===");

    return NextResponse.json({
      success: true,
      message: "Todo arreglado!",
      comprasProcesadas: comprasSnapshot.size,
      boletosActualizados: allBoletoUpdates.length,
      participantesActualizados: statsPorParticipante.size,
      missingRifaId,
      missingBoletos,
    });
  } catch (e) {
    const errorMsg = e instanceof Error ? e.message : String(e);
    console.error("[api/admin/fix-all] Error:", errorMsg);
    console.error("[api/admin/fix-all] Error stack:", e instanceof Error ? e.stack : "");
    return NextResponse.json({ error: "Error al arreglar datos", details: errorMsg }, { status: 500 });
  }
}
