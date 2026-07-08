import { db } from "./firebase"; // ajusta esta ruta al archivo donde inicializas Firestore
import {
	collection,
	doc,
	getDoc,
	getDocs,
	addDoc,
	updateDoc,
	query,
	where,
	orderBy,
	limit,
	Timestamp,
} from "@firebase/firestore";
import { obtenerPremioPorId, asignarPremioARifa, obtenerPremiosDisponibles, Premio } from "./premios-db";

export type EstadoRifa = "activa" | "finalizada" | "cancelada" | "inactiva";

export type Rifa = {
	id: string;
	nombre: string;
	descripcion?: string;
	premioId?: string; // Referencia al premio en la colección premios
	premioNombre?: string; // Campo redundante para compatibilidad
	premioImagenUrl?: string; // Campo redundante para compatibilidad
	premioValor?: number; // Campo redundante para compatibilidad
	precioBoleto: number;
	totalBoletos: number;
	fechaSorteo: string; // formato ISO "YYYY-MM-DD"
	estado: EstadoRifa;
	boletoGanadorId?: string;
	numeroGanador?: number;
	createdAt?: Timestamp;
};

const COLECCION = "rifas";

/** Devuelve la rifa que está actualmente activa (solo debería existir una a la vez). */
export async function obtenerRifaActiva(): Promise<Rifa | null> {
	const q = query(collection(db, COLECCION), where("estado", "==", "activa"), limit(1));
	const snap = await getDocs(q);
	if (snap.empty) return null;
	const d = snap.docs[0];
	return { id: d.id, ...(d.data() as Omit<Rifa, "id">) };
}

export async function obtenerRifaPorId(id: string): Promise<Rifa | null> {
	const ref = doc(db, COLECCION, id);
	const snap = await getDoc(ref);
	if (!snap.exists()) return null;
	return { id: snap.id, ...(snap.data() as Omit<Rifa, "id">) };
}

/** Historial completo de rifas (activas, finalizadas, canceladas), más recientes primero. */
export async function obtenerTodasRifas(): Promise<Rifa[]> {
	const q = query(collection(db, COLECCION), orderBy("createdAt", "desc"));
	const snap = await getDocs(q);
	return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Rifa, "id">) }));
}

/** Crea una nueva rifa en estado "activa". Recuerda llamar luego a generarBoletosParaRifa(). */
export async function crearRifa(
	datos: Omit<Rifa, "id" | "estado" | "createdAt" | "boletoGanadorId" | "numeroGanador">
): Promise<string> {
	const ref = await addDoc(collection(db, COLECCION), {
		...datos,
		estado: "activa",
		createdAt: Timestamp.now(),
	});
	return ref.id;
}

export async function actualizarRifa(id: string, datos: Partial<Rifa>): Promise<void> {
	await updateDoc(doc(db, COLECCION, id), datos);
}

/** Marca la rifa como finalizada y registra el boleto/número ganador (resultado del sorteo). */
export async function finalizarRifaConGanador(
	rifaId: string,
	boletoGanadorId: string,
	numeroGanador: number
): Promise<void> {
	await updateDoc(doc(db, COLECCION, rifaId), {
		estado: "finalizada",
		boletoGanadorId,
		numeroGanador,
	});
}

export async function cancelarRifa(rifaId: string): Promise<void> {
	const rifaRef = doc(db, COLECCION, rifaId);
	const rifaSnap = await getDoc(rifaRef);
	
	if (rifaSnap.exists()) {
		const rifaData = rifaSnap.data();
		// Si la rifa tiene un premio asignado, liberarlo
		if (rifaData.premioId) {
			await updateDoc(doc(db, "premios", rifaData.premioId), {
				estado: "disponible",
				rifaId: null,
				updatedAt: Timestamp.now(),
			});
		}
	}
	
	await updateDoc(rifaRef, { estado: "cancelada" });
}

/** Días restantes hasta el sorteo (negativo si ya pasó). Útil para el countdown del panel admin. */
export function diasHastaSorteo(fechaSorteo: string): number {
	const hoy = new Date();
	hoy.setHours(0, 0, 0, 0);
	const fecha = new Date(fechaSorteo + "T00:00:00");
	const diffMs = fecha.getTime() - hoy.getTime();
	return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/** Crea una nueva rifa en estado "activa" usando un premio del inventario. Recuerda llamar luego a generarBoletosParaRifa(). */
export async function crearRifaConPremio(
	datos: Omit<Rifa, "id" | "estado" | "createdAt" | "boletoGanadorId" | "numeroGanador" | "premioId" | "premioNombre" | "premioImagenUrl" | "premioValor">,
	premioId: string
): Promise<string> {
	// Obtener el premio del inventario
	const premio = await obtenerPremioPorId(premioId);
	if (!premio) {
		throw new Error("Premio no encontrado");
	}

	// Verificar que el premio esté disponible
	if (premio.estado !== "disponible" || premio.stock <= 0) {
		throw new Error("El premio no está disponible");
	}

	// Crear la rifa con los datos del premio
	const ref = await addDoc(collection(db, COLECCION), {
		...datos,
		premioId,
		premioNombre: premio.nombre,
		premioImagenUrl: premio.imagen,
		premioValor: premio.valor,
		estado: "activa",
		createdAt: Timestamp.now(),
	});

	// Asignar el premio a la rifa
	await asignarPremioARifa(premioId, ref.id);

	return ref.id;
}

/** Obtiene los premios disponibles para crear rifas */
export async function obtenerPremiosParaRifas(): Promise<Premio[]> {
	return await obtenerPremiosDisponibles();
}