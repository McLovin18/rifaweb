import { db } from "./firebase"; // ajusta esta ruta al archivo donde inicializas Firestore
import {
	collection,
	doc,
	getDoc,
	getDocs,
	addDoc,
	updateDoc,
	query,
	orderBy,
	limit as fbLimit,
	Timestamp,
} from "@firebase/firestore";

export type Participante = {
	id: string;
	nombre: string;
	telefono?: string;
	email?: string;
	totalBoletosComprados: number;
	totalGastado: number;
	createdAt?: Timestamp;
};

const COLECCION = "participantes";

export async function obtenerTodosParticipantes(): Promise<Participante[]> {
	const q = query(collection(db, COLECCION), orderBy("createdAt", "desc"));
	const snap = await getDocs(q);
	return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Participante, "id">) }));
}

/** Últimos participantes registrados, para mostrar en el panel de admin. */
export async function obtenerUltimosParticipantes(cantidad = 5): Promise<Participante[]> {
	const q = query(collection(db, COLECCION), orderBy("createdAt", "desc"), fbLimit(cantidad));
	const snap = await getDocs(q);
	return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Participante, "id">) }));
}

export async function obtenerParticipantePorId(id: string): Promise<Participante | null> {
	const ref = doc(db, COLECCION, id);
	const snap = await getDoc(ref);
	if (!snap.exists()) return null;
	return { id: snap.id, ...(snap.data() as Omit<Participante, "id">) };
}

export async function crearParticipante(
	datos: Omit<Participante, "id" | "createdAt" | "totalBoletosComprados" | "totalGastado">
): Promise<string> {
	const ref = await addDoc(collection(db, COLECCION), {
		...datos,
		totalBoletosComprados: 0,
		totalGastado: 0,
		createdAt: Timestamp.now(),
	});
	return ref.id;
}

/** Suma boletos y monto gastado tras una compra. Llamar junto con venderBoleto(). */
export async function incrementarComprasParticipante(
	id: string,
	cantidadBoletos: number,
	montoGastado: number
): Promise<void> {
	const participante = await obtenerParticipantePorId(id);
	if (!participante) return;
	await updateDoc(doc(db, COLECCION, id), {
		totalBoletosComprados: participante.totalBoletosComprados + cantidadBoletos,
		totalGastado: participante.totalGastado + montoGastado,
	});
}