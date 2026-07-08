import { db, storage } from "./firebase";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  Timestamp,
  collection,
  getDocs,
  writeBatch,
} from "@firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL
} from "@firebase/storage";
import { auth } from "./firebase";
import { getIdToken } from "@firebase/auth";
import {
  cleanUndefinedDeep,
  isPersistableImageUrl,
  mergeSectionsPreferImages,
  mergeSectionsWithStoredImages,
  normalizeSectionForRead,
  prepareSectionsForSave,
} from "./landing-sections-utils";
import { normalizeHeroSectionProps } from "./landing-hero-utils";
import { ensureAdminFirebaseAuth } from "./landing-auth";

// Estructura por defecto de la landing page
export const DEFAULT_LANDING = {
  hero: {
    title: "Bienvenido a TecnoThings",
    subtitle: "Tecnología de calidad para tu negocio",
    image: null,
    buttonText: "Explorar productos",
    buttonLink: "/tienda"
  },
  featuredProducts: [],
  categories: [], // NUEVO: categorías principales
  benefits: [
    {
      icon: "local_shipping",
      title: "Envíos rápidos",
      description: "Recibe tus productos en tiempo récord."
    },
    {
      icon: "verified",
      title: "Garantía de calidad",
      description: "Solo productos originales y garantizados."
    },
    {
      icon: "support_agent",
      title: "Soporte experto",
      description: "Atención personalizada para tu negocio."
    }
  ],
  testimonials: [], // NUEVO: testimonios de clientes
  brands: [], // NUEVO: marcas asociadas
  sections: [],
  updatedAt: Timestamp.now()
};

const getLandingRef = () => doc(db, "landingPage", "main");

const getAdminAuthHeaders = async () => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const user = auth.currentUser;
  if (user) {
    const token = await getIdToken(user, true);
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

const fetchLandingFromApi = async (version: "draft" | "published") => {
  const headers = await getAdminAuthHeaders();
  const res = await fetch(`/api/admin/landing?version=${version}`, {
    method: "GET",
    headers,
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Error leyendo landing desde API");
  }
  return data;
};

/** Crea el documento raíz si aún no existe (update/batch.update fallan sin él). */
const ensureLandingDoc = async () => {
  const landingRef = getLandingRef();
  const snap = await getDoc(landingRef);
  if (!snap.exists()) {
    await setDoc(landingRef, {
      ...DEFAULT_LANDING,
      updatedAt: Timestamp.now(),
    });
  }
  return landingRef;
};

/**
 * Obtiene la landing en modo "draft" o "published".
 * 
 * - Hero y featuredProducts se resuelven desde heroDraft/heroPublished o los
 *   campos legacy hero/featuredProducts.
 * - Las secciones se leen desde las subcolecciones sectionsDraft/sectionsPublished
 *   y, si no hay datos, se hace fallback al array legacy sections.
 */
const getLandingByVersion = async (version: "draft" | "published") => {
  let base: any | null = null;
  const landingRef = getLandingRef();

  try {
    const landingSnap = await getDoc(landingRef);

    if (landingSnap.exists()) {
      base = landingSnap.data();
    } else {
      // No intentar crear el documento automáticamente, usar DEFAULT_LANDING
      base = DEFAULT_LANDING;
    }
  } catch (error) {
    // Si hay error de permisos o el documento no existe, usar DEFAULT_LANDING
    console.error("Error obteniendo landing page:", error);
    base = DEFAULT_LANDING;
  }

    // Hero draft/published con fallback al legacy hero
    const heroKey = version === "draft" ? "heroDraft" : "heroPublished";
    let hero: any =
      base[heroKey] ||
      base.hero ||
      (version === "published" ? DEFAULT_LANDING.hero : null);

    // En el editor (draft) no queremos que aparezca el hero
    // por defecto "Bienvenido a TecnoThings" como si fuera
    // una sección creada por el usuario. Si no hay heroDraft
    // y el hero almacenado coincide con el DEFAULT_LANDING.hero,
    // devolvemos null para que el preview no lo pinte.
    if (version === "draft" && !base[heroKey] && base.hero) {
      const isDefaultHero =
        base.hero.title === DEFAULT_LANDING.hero.title &&
        base.hero.subtitle === DEFAULT_LANDING.hero.subtitle &&
        base.hero.buttonText === DEFAULT_LANDING.hero.buttonText &&
        base.hero.buttonLink === DEFAULT_LANDING.hero.buttonLink;
      if (isDefaultHero) {
        hero = null;
      }
    }

    // Productos destacados draft/published con fallback
    const featuredKey =
      version === "draft"
        ? "featuredProductsDraft"
        : "featuredProductsPublished";
    const featuredProducts =
      base[featuredKey] ||
      base.featuredProducts ||
      [];

    // Secciones desde subcolección + fallback al array legacy
    let sections: any[] = [];
    try {
      const colName =
        version === "draft" ? "sectionsDraft" : "sectionsPublished";
      const sectionsCol = collection(landingRef, colName);
      const snap = await getDocs(sectionsCol);
      if (!snap.empty) {
        sections = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      }
    } catch (err) {
      console.error("Error leyendo secciones de landing:", err);
      // Silenciosamente usar secciones legacy si hay error de permisos
    }

    if (!sections.length) {
      const versionKey =
        version === "draft" ? "sectionsDraft" : "sectionsPublished";
      sections =
        base[versionKey] ||
        base.sections ||
        DEFAULT_LANDING.sections ||
        [];
    } else {
      const versionKey =
        version === "draft" ? "sectionsDraft" : "sectionsPublished";
      const fromMain = base[versionKey] || base.sections || [];
      if (fromMain.length) {
        sections = mergeSectionsPreferImages(sections, fromMain);
      }
    }

    sections = sections.map(normalizeSectionForRead);

    return {
      id: "main",
      hero,
      featuredProducts,
      categories: base.categories ?? DEFAULT_LANDING.categories,
      benefits: base.benefits ?? DEFAULT_LANDING.benefits,
      testimonials: base.testimonials ?? DEFAULT_LANDING.testimonials,
      brands: base.brands ?? DEFAULT_LANDING.brands,
      sections,
    };
};

// Landing publicada (uso público)
export const getLandingPage = async () => getLandingByVersion("published");

// Landing en borrador (uso editor admin)
export const getLandingDraft = async () => {
  try {
    return await getLandingByVersion("draft");
  } catch (clientError) {
    console.warn(
      "[landing] Lectura cliente falló, intentando API:",
      clientError
    );
    if (typeof window !== "undefined") {
      return await fetchLandingFromApi("draft");
    }
    throw clientError;
  }
};

export const initializeLandingPage = async () => {
  try {
    const landingRef = getLandingRef();
    await setDoc(landingRef, DEFAULT_LANDING);
    console.log("✅ Landing page inicializada");
  } catch (error) {
    console.error("Error inicializando landing page:", error);
  }
};
/**
 * Actualiza el HERO en draft (por defecto) o en published.
 */
export const updateHero = async (
  heroData: any,
  version: "draft" | "published" = "draft"
) => {
  try {
    const landingRef = await ensureLandingDoc();
    const key = version === "draft" ? "heroDraft" : "heroPublished";
    await updateDoc(landingRef, {
      [key]: {
        title: heroData.title || "",
        subtitle: heroData.subtitle || "",
        buttonText: heroData.buttonText || "Explorar",
        buttonLink: heroData.buttonLink || "/",
        image: heroData.image || null,
        badge: heroData.badge || "",
      },
      updatedAt: Timestamp.now(),
    });
    return { success: true };
  } catch (error) {
    console.error("Error actualizando hero:", error);
    throw error;
  }
};

export const uploadLandingImage = async (imageFile: any, type = "hero") => {
  try {
    await ensureAdminFirebaseAuth();
    const rawName = String(imageFile.name || "image");
    const ext = rawName.includes(".") ? rawName.slice(rawName.lastIndexOf(".")) : "";
    const baseName = rawName
      .slice(0, rawName.length - ext.length)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80);
    const safeName = `${Date.now()}-${baseName || "image"}${ext.toLowerCase()}`;
    const fileRef = ref(storage, `landing_page/${type}/${safeName}`);
    await uploadBytes(fileRef, imageFile);
    const downloadURL = await getDownloadURL(fileRef);
    if (!isPersistableImageUrl(downloadURL)) {
      throw new Error("Storage devolvió una URL de imagen inválida.");
    }
    return downloadURL;
  } catch (error) {
    console.error("Error subiendo imagen de landing:", error);
    throw error;
  }
};
/**
 * Actualiza los productos destacados en draft (por defecto) o en published.
 */
export const updateFeaturedProducts = async (
  productIds: string[],
  version: "draft" | "published" = "draft"
) => {
  try {
    const landingRef = await ensureLandingDoc();
    const key =
      version === "draft"
        ? "featuredProductsDraft"
        : "featuredProductsPublished";
    await updateDoc(landingRef, {
      [key]: productIds,
      updatedAt: Timestamp.now(),
    });
    return { success: true };
  } catch (error) {
    console.error("Error actualizando productos destacados:", error);
    throw error;
  }
};

export const updateCategories = async (categoryIds: any) => {
  try {
    const landingRef = await ensureLandingDoc();
    await updateDoc(landingRef, {
      categories: categoryIds,
      updatedAt: Timestamp.now()
    });
    return { success: true };
  } catch (error) {
    console.error("Error actualizando categorías:", error);
    throw error;
  }
};

export const updateBenefits = async (benefits: any) => {
  try {
    const landingRef = await ensureLandingDoc();
    await updateDoc(landingRef, {
      benefits,
      updatedAt: Timestamp.now()
    });
    return { success: true };
  } catch (error) {
    console.error("Error actualizando beneficios:", error);
    throw error;
  }
};

export const updateTestimonials = async (testimonials: any) => {
  try {
    const landingRef = await ensureLandingDoc();
    await updateDoc(landingRef, {
      testimonials,
      updatedAt: Timestamp.now()
    });
    return { success: true };
  } catch (error) {
    console.error("Error actualizando testimonios:", error);
    throw error;
  }
};

export const updateBrands = async (brands: any) => {
  try {
    const landingRef = await ensureLandingDoc();
    await updateDoc(landingRef, {
      brands,
      updatedAt: Timestamp.now()
    });
    return { success: true };
  } catch (error) {
    console.error("Error actualizando marcas:", error);
    throw error;
  }
};

export const addSection = async (sectionData: any) => {
  try {
    const landingRef = await ensureLandingDoc();
    const landing = await getLandingPage();
    const newSection = {
      id: `section-${Date.now()}`,
      title: sectionData.title,
      content: sectionData.content,
      image: sectionData.image || null,
      order: landing.sections?.length + 1 || 1
    };
    const sections = landing.sections || [];
    sections.push(newSection);
    await updateDoc(landingRef, {
      sections: sections,
      updatedAt: Timestamp.now()
    });
    return newSection;
  } catch (error) {
    console.error("Error añadiendo sección:", error);
    throw error;
  }
};

export const updateSection = async (sectionId: string, sectionData: any) => {
  try {
    const landing = await getLandingPage();
    const landingRef = await ensureLandingDoc();
    const sections = landing.sections || [];
    const sectionIndex = sections.findIndex(s => s.id === sectionId);
    if (sectionIndex !== -1) {
      sections[sectionIndex] = {
        ...sections[sectionIndex],
        ...sectionData,
        id: sectionId
      };
      await updateDoc(landingRef, {
        sections: sections,
        updatedAt: Timestamp.now()
      });
      return sections[sectionIndex];
    }
    throw new Error("Sección no encontrada");
  } catch (error) {
    console.error("Error actualizando sección:", error);
    throw error;
  }
};

/**
 * Serializa una sección para Firestore (solo campos persistibles).
 */
const toFirestoreSection = (section: any) =>
  cleanUndefinedDeep({
    id: section.id,
    type: section.type,
    props: section.props ?? {},
    styles: section.styles ?? {},
    fieldStyles: section.fieldStyles ?? {},
    fieldPositions: section.fieldPositions ?? {},
    order: section.order ?? 1,
    hidden: section.hidden ?? false,
  });

/**
 * Guarda secciones directamente con el SDK cliente (misma auth que Storage).
 */
const saveLandingSectionsClient = async (
  sections: any[],
  version: "draft" | "published" = "draft"
) => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Debes iniciar sesión como admin para guardar la landing.");
  }

  await getIdToken(user, true);

  const landingRef = await ensureLandingDoc();
  const colName = version === "draft" ? "sectionsDraft" : "sectionsPublished";
  const sectionsCol = collection(db, "landingPage", "main", colName);
  const versionKey = version === "draft" ? "sectionsDraft" : "sectionsPublished";

  const existingSnap = await getDocs(sectionsCol);
  const storedById = new Map<string, any>(
    existingSnap.docs.map((docSnap) => [
      docSnap.id,
      { id: docSnap.id, ...docSnap.data() },
    ])
  );

  const mainSnap = await getDoc(landingRef);
  const mainData = mainSnap.data() || {};
  for (const s of mainData[versionKey] || mainData.sections || []) {
    if (s?.id && !storedById.has(s.id)) storedById.set(s.id, s);
  }

  const merged = mergeSectionsWithStoredImages(sections, storedById);
  const sanitized = prepareSectionsForSave(merged).map(toFirestoreSection);

  const batch = writeBatch(db);

  existingSnap.docs.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });

  sanitized.forEach((section) => {
    batch.set(doc(sectionsCol, section.id), section);
  });

  batch.set(
    landingRef,
    cleanUndefinedDeep({
      updatedAt: Timestamp.now(),
      sections: sanitized,
      [versionKey]: sanitized,
    }),
    { merge: true }
  );

  await batch.commit();
  return { success: true, sections: sanitized, source: "client" as const };
};

/**
 * Actualiza solo la imagen de una sección (evita sobrescrituras por guardados completos).
 */
const patchLandingSectionImageClient = async (
  sectionId: string,
  imageUrl: string,
  options: {
    itemIndex?: number;
    fieldName?: string;
    version?: "draft" | "published";
    sectionFallback?: any;
    allSections?: any[];
  } = {}
) => {
  await ensureAdminFirebaseAuth();

  const version = options.version ?? "draft";
  const fieldName = options.fieldName ?? "image";
  const colName = version === "draft" ? "sectionsDraft" : "sectionsPublished";
  const sectionRef = doc(db, "landingPage", "main", colName, sectionId);
  const landingRef = await ensureLandingDoc();

  let section: any = null;
  const sectionSnap = await getDoc(sectionRef);
  if (sectionSnap.exists()) {
    section = { id: sectionId, ...sectionSnap.data() };
  }

  if (!section) {
    const mainSnap = await getDoc(landingRef);
    const base = mainSnap.data() || {};
    const versionKey = version === "draft" ? "sectionsDraft" : "sectionsPublished";
    const fromMain = base[versionKey] || base.sections || [];
    section = fromMain.find((s: any) => s.id === sectionId) ?? null;
  }

  if (!section && options.sectionFallback) {
    section = options.sectionFallback;
  }

  if (!section) {
    throw new Error(`Sección no encontrada: ${sectionId}`);
  }

  const props = { ...(section.props || {}) };

  if (typeof options.itemIndex === "number" && fieldName === "image") {
    const items = Array.isArray(props.items) ? [...props.items] : [];
    while (items.length <= options.itemIndex) {
      items.push({});
    }
    items[options.itemIndex] = {
      ...items[options.itemIndex],
      image: imageUrl,
    };
    props.items = items;
    if (section.type === "hero") {
      Object.assign(props, normalizeHeroSectionProps(props));
    }
  } else {
    props[fieldName] = imageUrl;
    if (section.type === "hero" && fieldName === "image") {
      Object.assign(props, normalizeHeroSectionProps(props));
    }
  }

  const updatedSection = toFirestoreSection({ ...section, props });

  const sectionsCol = collection(db, "landingPage", "main", colName);
  let nextSections: any[];

  if (options.allSections?.length) {
    nextSections = prepareSectionsForSave(
      options.allSections.map((s) =>
        s.id === sectionId ? { ...s, props: updatedSection.props } : s
      )
    ).map(toFirestoreSection);
  } else {
    const colSnap = await getDocs(sectionsCol);
    const fromCol = colSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const mergedSections = fromCol.some((s) => s.id === sectionId)
      ? fromCol.map((s) => (s.id === sectionId ? updatedSection : s))
      : [...fromCol, updatedSection];
    nextSections = prepareSectionsForSave(mergedSections).map(toFirestoreSection);
  }

  const versionKey = version === "draft" ? "sectionsDraft" : "sectionsPublished";
  const batch = writeBatch(db);

  nextSections.forEach((s) => {
    batch.set(doc(sectionsCol, s.id), s);
  });

  batch.set(
    landingRef,
    cleanUndefinedDeep({
      updatedAt: Timestamp.now(),
      sections: nextSections,
      [versionKey]: nextSections,
    }),
    { merge: true }
  );
  await batch.commit();

  return { success: true, section: updatedSection, source: "client" as const };
};

const patchLandingSectionImageViaApi = async (
  sectionId: string,
  imageUrl: string,
  options: {
    itemIndex?: number;
    fieldName?: string;
    version?: "draft" | "published";
    sectionFallback?: any;
    allSections?: any[];
  } = {}
) => {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin/landing", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify({
      action: "patch-image",
      sectionId,
      imageUrl,
      itemIndex: options.itemIndex,
      fieldName: options.fieldName,
      sectionFallback: options.sectionFallback,
      allSections: options.allSections,
      version: options.version ?? "draft",
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Error guardando imagen en Firebase (API)");
  }
  return { ...data, source: "api" as const };
};

export const patchLandingSectionImage = async (
  sectionId: string,
  imageUrl: string,
  options: {
    itemIndex?: number;
    fieldName?: string;
    version?: "draft" | "published";
    sectionFallback?: any;
    allSections?: any[];
  } = {}
) => {
  if (!isPersistableImageUrl(imageUrl)) {
    throw new Error(
      "URL de imagen inválida. La imagen debe subirse a Firebase Storage primero."
    );
  }

  if (typeof window === "undefined") {
    throw new Error("patchLandingSectionImage solo puede usarse en el cliente.");
  }

  try {
    return await patchLandingSectionImageViaApi(sectionId, imageUrl, options);
  } catch (apiError) {
    console.warn("[landing] Patch API falló, intentando Firestore cliente:", apiError);
    return patchLandingSectionImageClient(sectionId, imageUrl, options);
  }
};

const saveLandingSectionsViaApi = async (
  sections: any[],
  version: "draft" | "published" = "draft"
) => {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin/landing", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify({ action: "save", sections, version }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Error guardando secciones en Firebase (API)");
  }
  return { ...data, source: "api" as const };
};

const publishLandingViaApi = async (sections?: any[]) => {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin/landing", {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify({ action: "publish", sections }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Error publicando la landing (API)");
  }
  return data;
};

const publishLandingClient = async (sections?: any[]) => {
  let sectionsToPublish = sections;

  if (sectionsToPublish?.length) {
    await saveLandingSectionsClient(sectionsToPublish, "draft");
  } else {
    const draft = await getLandingByVersion("draft");
    sectionsToPublish = draft.sections || [];
  }

  if (!sectionsToPublish?.length) {
    throw new Error(
      "No hay secciones en borrador para publicar. Agrega secciones y guarda primero."
    );
  }

  await saveLandingSectionsClient(sectionsToPublish, "published");

  const draft = await getLandingByVersion("draft");
  await updateDoc(await ensureLandingDoc(), cleanUndefinedDeep({
    heroPublished: draft.hero,
    featuredProductsPublished: draft.featuredProducts || [],
    hero: draft.hero,
    featuredProducts: draft.featuredProducts || [],
    sections: prepareSectionsForSave(sectionsToPublish).map(toFirestoreSection),
    updatedAt: Timestamp.now(),
  }));

  return { success: true, sections: sectionsToPublish, source: "client" as const };
};

export const deleteSection = async (sectionId: string) => {
  try {
    // Esta función queda para compatibilidad pero el editor actual
    // trabaja sobre subcolecciones vía saveLandingSections.
    const landing = await getLandingByVersion("draft");
    const filtered = landing.sections?.filter((s) => s.id !== sectionId) || [];
    await saveLandingSections(filtered);
    return { success: true, sections: filtered };
  } catch (error) {
    console.error("Error eliminando sección:", error);
    throw error;
  }
};
/**
 * Guarda TODAS las secciones en la subcolección correspondiente (draft o published).
 * Se reemplaza por completo el contenido de la subcolección.
 */
export const saveLandingSections = async (
  sections: any[],
  version: "draft" | "published" = "draft"
) => {
  if (typeof window === "undefined") {
    throw new Error(
      "saveLandingSections solo puede usarse en el cliente. En el servidor usa landing-db-server."
    );
  }

  try {
    return await saveLandingSectionsViaApi(sections, version);
  } catch (apiError) {
    console.warn("[landing] Guardado API falló, intentando Firestore cliente:", apiError);
    try {
      return await saveLandingSectionsClient(sections, version);
    } catch (clientError) {
      console.error("[landing] Guardado cliente también falló:", clientError);
      throw apiError;
    }
  }
};

/**
 * Carga solo las secciones de una versión concreta.
 */
export const getLandingSections = async (
  version: "draft" | "published" = "draft"
) => {
  try {
    const landing = await getLandingByVersion(version);
    return landing.sections || [];
  } catch (error) {
    console.error("Error cargando secciones:", error);
    return [];
  }
};

/**
 * Copia el estado de draft a published (hero, destacados y secciones).
 * Si se pasan `sections`, primero se guardan en draft.
 */
export const publishLanding = async (sections?: any[]) => {
  if (typeof window === "undefined") {
    throw new Error(
      "publishLanding solo puede usarse en el cliente. En el servidor usa landing-db-server."
    );
  }

  try {
    return await publishLandingViaApi(sections);
  } catch (apiError) {
    console.warn("[landing] Publicación API falló, intentando Firestore cliente:", apiError);
    try {
      return await publishLandingClient(sections);
    } catch (clientError) {
      console.error("[landing] Publicación cliente también falló:", clientError);
      throw apiError;
    }
  }
};
