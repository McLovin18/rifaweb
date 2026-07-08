import { db } from "./firebase"; // ajusta esta ruta al archivo donde inicializas Firestore
import {
	collection,
	doc,
	getDocs,
	writeBatch,
	updateDoc,
	query,
	where,
	orderBy,
	Timestamp,
} from "@firebase/firestore";

export type EstadoBoleto = "disponible" | "reservado" | "vendido";

export type Boleto = {
	id: string;
	rifaId: string;
	numero: number;
	estado: EstadoBoleto;
	participanteId?: string;
	participanteNombre?: string;
	metodoPago?: string;
	fechaVenta?: Timestamp;
};

const COLECCION = "boletos";

/**
 * Genera todos los boletos numerados (0..totalBoletos-1) para una rifa nueva.
 * Firestore permite máximo 500 operaciones por batch, así que se divide en lotes.
 */
export async function generarBoletosParaRifa(rifaId: string, totalBoletos: number): Promise<void> {
	const TAMANO_LOTE = 450;
	for (let inicio = 0; inicio < totalBoletos; inicio += TAMANO_LOTE) {
		const batch = writeBatch(db);
		const fin = Math.min(inicio + TAMANO_LOTE, totalBoletos);
		for (let numero = inicio; numero < fin; numero++) {
			const ref = doc(collection(db, COLECCION));
			batch.set(ref, {
				rifaId,
				numero,
				estado: "disponible",
			});
		}
		await batch.commit();
	}
}

export async function obtenerBoletosPorRifa(rifaId: string): Promise<Boleto[]> {
	console.log("[obtenerBoletosPorRifa] rifaId:", rifaId);
	const q = query(collection(db, COLECCION), where("rifaId", "==", rifaId), orderBy("numero", "asc"));
	const snap = await getDocs(q);
	console.log("[obtenerBoletosPorRifa] total boletos found:", snap.size);
	const boletos = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Boleto, "id">) }));
	console.log("[obtenerBoletosPorRifa] boletos data:", boletos);
	return boletos;
}

export async function obtenerBoletosVendidos(rifaId: string): Promise<Boleto[]> {
	const q = query(
		collection(db, COLECCION),
		where("rifaId", "==", rifaId),
		where("estado", "==", "vendido")
	);
	const snap = await getDocs(q);
	return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Boleto, "id">) }));
}

export async function obtenerBoletosDisponibles(rifaId: string): Promise<Boleto[]> {
	const q = query(
		collection(db, COLECCION),
		where("rifaId", "==", rifaId),
		where("estado", "==", "disponible")
	);
	const snap = await getDocs(q);
	return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Boleto, "id">) }));
}

export async function obtenerBoletosPorParticipante(participanteId: string): Promise<Boleto[]> {
	const q = query(collection(db, COLECCION), where("participanteId", "==", participanteId));
	const snap = await getDocs(q);
	return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Boleto, "id">) }));
}

export async function venderBoleto(
	boletoId: string,
	participanteId: string,
	participanteNombre: string,
	metodoPago: string
): Promise<void> {
	await updateDoc(doc(db, COLECCION, boletoId), {
		estado: "vendido",
		participanteId,
		participanteNombre,
		metodoPago,
		fechaVenta: Timestamp.now(),
	});
}

export async function reservarBoleto(boletoId: string, participanteId: string): Promise<void> {
	await updateDoc(doc(db, COLECCION, boletoId), {
		estado: "reservado",
		participanteId,
	});
}

export async function liberarBoleto(boletoId: string): Promise<void> {
	await updateDoc(doc(db, COLECCION, boletoId), {
		estado: "disponible",
		participanteId: null,
		participanteNombre: null,
	});
}

/** Busca el boleto correspondiente a un número ganador dentro de una rifa (para el sorteo). */
export async function obtenerBoletoPorNumero(rifaId: string, numero: number): Promise<Boleto | null> {
	const q = query(
		collection(db, COLECCION),
		where("rifaId", "==", rifaId),
		where("numero", "==", numero)
	);
	const snap = await getDocs(q);
	if (snap.empty) return null;
	const d = snap.docs[0];
	return { id: d.id, ...(d.data() as Omit<Boleto, "id">) };
}

// Función temporal para debug: obtener todos los boletos
export async function obtenerTodosLosBoletosDebug(): Promise<Boleto[]> {
	const snap = await getDocs(collection(db, COLECCION));
	console.log("[obtenerTodosLosBoletosDebug] total boletos en DB:", snap.size);
	const boletos = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Boleto, "id">) }));
	
	// Agrupar boletos por rifaId
	const boletosPorRifa = new Map<string, Boleto[]>();
	boletos.forEach(b => {
		if (!boletosPorRifa.has(b.rifaId)) {
			boletosPorRifa.set(b.rifaId, []);
		}
		boletosPorRifa.get(b.rifaId)!.push(b);
	});
	
	console.log("[obtenerTodosLosBoletosDebug] boletos por rifaId:");
	boletosPorRifa.forEach((boletoList, rifaId) => {
		console.log(`  - Rifas con id ${rifaId}: ${boletoList.length} boletos`);
		console.log(`    - Vendidos: ${boletoList.filter(b => b.estado === "vendido").length}`);
		console.log(`    - Reservados: ${boletoList.filter(b => b.estado === "reservado").length}`);
		console.log(`    - Disponibles: ${boletoList.filter(b => b.estado === "disponible").length}`);
	});
	
	return boletos;
}