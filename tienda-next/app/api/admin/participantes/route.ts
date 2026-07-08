import { NextResponse } from "next/server";
import admin, { adminAuth } from "../../../lib/firebase-admin";

// DESHABILITAR CACHÉ POR COMPLETO
export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    const firestore = admin.firestore();

    console.log("[api/admin/participantes] ===== INICIANDO ======");
    console.log("[api/admin/participantes] SIN CACHÉ!");

    // Paso 1: OBTENER TODO LO QUE HAY EN COMPRAS Y LO IMPRIMIMOS
    const comprasSnapshot = await firestore.collection("compras").get();
    console.log(`[api/admin/participantes] Compras encontradas: ${comprasSnapshot.size}`);
    
    const todasLasCompras = [];
    comprasSnapshot.forEach(doc => {
      const data = doc.data();
      todasLasCompras.push({ id: doc.id, ...data });
      console.log(`[api/admin/participantes]   - Compra ${doc.id}:`, JSON.stringify(data, null, 2));
    });

    // Paso 2: CALCULAR ESTADÍSTICAS A MANO (buscando userId o participanteId)
    const statsPorParticipante = new Map();
    
    for (const compra of todasLasCompras) {
      // BUSCAMOS AMBOS CAMPOS!
      const uid = compra.participanteId || compra.userId; 
      console.log(`[api/admin/participantes] Analizando compra ${compra.id} → uid encontrado: ${uid} (participanteId=${compra.participanteId}, userId=${compra.userId})`);
      
      if (!uid) continue;

      if (!statsPorParticipante.has(uid)) {
        statsPorParticipante.set(uid, {
          totalBoletosComprados: 0,
          totalGastado: 0,
          totalOrdenes: 0,
          pedidosAprobados: 0,
          nombre: compra.participanteNombre || compra.clienteNombre,
          email: compra.participanteEmail || compra.clienteEmail
        });
      }

      const current = statsPorParticipante.get(uid);
      current.totalOrdenes += 1;

      if (compra.estado === "aprobada") {
        current.pedidosAprobados += 1;
        current.totalGastado += (compra.total || 0);
        current.totalBoletosComprados += (compra.boletos || []).length;
        console.log(`[api/admin/participantes]   ✅ Aprobada: +${(compra.boletos || []).length} boletos, +$${compra.total || 0}`);
      }
    }

    console.log(`[api/admin/participantes] ===== STATS CALCULADAS ======`);
    console.log(Array.from(statsPorParticipante.entries()));

    // Paso 3: Obtener usuarios de Auth y combinar
    const listUsersResult = await adminAuth.listUsers();
    const users = listUsersResult.users;

    const participantes = [];

    for (const user of users) {
      const stats = statsPorParticipante.get(user.uid) || {
        totalBoletosComprados: 0,
        totalGastado: 0,
        totalOrdenes: 0,
        pedidosAprobados: 0
      };

      participantes.push({
        uid: user.uid,
        email: user.email || stats.email || null,
        displayName: user.displayName || stats.nombre || "(sin nombre)",
        phoneNumber: user.phoneNumber || null,
        totalBoletosComprados: stats.totalBoletosComprados,
        totalGastado: stats.totalGastado,
        totalOrdenes: stats.totalOrdenes,
        pedidosAprobados: stats.pedidosAprobados,
        disabled: user.disabled,
        createdAt: user.metadata?.creationTime,
        lastLoginAt: user.metadata?.lastSignInTime,
      });
    }

    // Ordenar por gasto
    participantes.sort((a, b) => b.totalGastado - a.totalGastado);

    console.log(`[api/admin/participantes] ===== RESPUESTA FINAL ======`);
    console.log(participantes);

    return NextResponse.json({ participantes });
  } catch (e) {
    const errorMsg = e instanceof Error ? e.message : String(e);
    console.error("[api/admin/participantes] ERROR:", errorMsg);
    console.error("[api/admin/participantes] ERROR STACK:", e instanceof Error ? e.stack : "");
    return NextResponse.json({ error: "Error al obtener participantes", details: errorMsg }, { status: 500 });
  }
}
