import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
} from "@firebase/firestore";

const COLECCION = "premios";

export type Premio = {
  id?: string;
  nombre: string;
  descripcion: string;
  imagen: string;
  valor: number;
  stock: number;
  categoria: string;
  estado: "disponible" | "asignado" | "entregado";
  rifaId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

// Crear nuevo premio
export async function crearPremio(premio: Omit<Premio, "id" | "createdAt" | "updatedAt">): Promise<Premio> {
  const docRef = await addDoc(collection(db, COLECCION), {
    ...premio,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  const docSnap = await getDoc(docRef);
  return { id: docRef.id, ...docSnap.data() } as Premio;
}

// Obtener todos los premios
export async function obtenerPremios(): Promise<Premio[]> {
  const q = query(collection(db, COLECCION), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Premio));
}

// Obtener premio por ID
export async function obtenerPremioPorId(id: string): Promise<Premio | null> {
  const docSnap = await getDoc(doc(db, COLECCION, id));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Premio;
}

// Obtener premios por estado
export async function obtenerPremiosPorEstado(estado: Premio["estado"]): Promise<Premio[]> {
  const q = query(collection(db, COLECCION), where("estado", "==", estado));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Premio));
}

// Obtener premios por categoría
export async function obtenerPremiosPorCategoria(categoria: string): Promise<Premio[]> {
  const q = query(collection(db, COLECCION), where("categoria", "==", categoria));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Premio));
}

// Actualizar premio
export async function actualizarPremio(id: string, data: Partial<Premio>): Promise<void> {
  const updateData: any = { ...data, updatedAt: Timestamp.now() };
  
  // Si se cambia el estado a "disponible", limpiar el rifaId
  if (data.estado === "disponible") {
    updateData.rifaId = null;
  }
  
  await updateDoc(doc(db, COLECCION, id), updateData);
}

// Eliminar premio
export async function eliminarPremio(id: string): Promise<void> {
  await deleteDoc(doc(db, COLECCION, id));
}

// Asignar premio a una rifa
export async function asignarPremioARifa(premioId: string, rifaId: string): Promise<void> {
  await updateDoc(doc(db, COLECCION, premioId), {
    estado: "asignado",
    rifaId,
    updatedAt: Timestamp.now(),
  });
}

// Marcar premio como entregado
export async function marcarPremioEntregado(premioId: string): Promise<void> {
  await updateDoc(doc(db, COLECCION, premioId), {
    estado: "entregado",
    stock: 0,
    updatedAt: Timestamp.now(),
  });
}

// Obtener premios disponibles para asignar
export async function obtenerPremiosDisponibles(): Promise<Premio[]> {
  const q = query(
    collection(db, COLECCION),
    where("estado", "==", "disponible"),
    where("stock", ">", 0)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Premio));
}

// Obtener premios para rifas (disponibles y con stock)
export async function obtenerPremiosParaRifas(): Promise<Premio[]> {
  const q = query(
    collection(db, COLECCION),
    where("estado", "==", "disponible"),
    where("stock", ">", 0),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Premio));
}