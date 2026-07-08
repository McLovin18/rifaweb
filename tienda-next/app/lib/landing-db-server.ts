import "server-only";

import admin from "./firebase-admin";
import {
  cleanUndefinedDeep,
  isPersistableImageUrl,
  mergeSectionsPreferImages,
  mergeSectionsWithStoredImages,
  normalizeSectionForRead,
  prepareSectionsForSave,
} from "./landing-sections-utils";
import { normalizeHeroSectionProps } from "./landing-hero-utils";

const getLandingRef = () => admin.firestore().collection("landingPage").doc("main");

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

async function readSectionsFromCol(
  version: "draft" | "published"
): Promise<any[]> {
  const colName = version === "draft" ? "sectionsDraft" : "sectionsPublished";
  const snap = await getLandingRef().collection(colName).get();

  if (snap.empty) return [];

  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function saveLandingSectionsServer(
  sections: any[],
  version: "draft" | "published" = "draft"
) {
  const firestore = admin.firestore();
  const landingRef = getLandingRef();
  const colName = version === "draft" ? "sectionsDraft" : "sectionsPublished";
  const sectionsCol = landingRef.collection(colName);

  const existingSnap = await sectionsCol.get();
  const storedById = new Map<string, any>(
    existingSnap.docs.map((docSnap) => [
      docSnap.id,
      { id: docSnap.id, ...docSnap.data() },
    ])
  );

  const mainSnap = await landingRef.get();
  const mainData = mainSnap.exists ? mainSnap.data() || {} : {};
  const versionKey = version === "draft" ? "sectionsDraft" : "sectionsPublished";
  for (const s of mainData[versionKey] || mainData.sections || []) {
    if (s?.id && !storedById.has(s.id)) storedById.set(s.id, s);
  }

  const merged = mergeSectionsWithStoredImages(sections, storedById);
  const sanitized = prepareSectionsForSave(merged);

  const batch = firestore.batch();

  existingSnap.docs.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });

  sanitized.forEach((section) => {
    batch.set(sectionsCol.doc(section.id), {
      id: section.id,
      type: section.type,
      props: section.props ?? {},
      styles: section.styles ?? {},
      fieldStyles: section.fieldStyles ?? {},
      fieldPositions: section.fieldPositions ?? {},
      order: section.order ?? 1,
      hidden: section.hidden ?? false,
    });
  });

  const mainDocUpdate: Record<string, any> = {
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    sections: sanitized,
  };
  if (version === "draft") {
    mainDocUpdate.sectionsDraft = sanitized;
  } else {
    mainDocUpdate.sectionsPublished = sanitized;
  }

  batch.set(landingRef, cleanUndefinedDeep(mainDocUpdate), { merge: true });
  await batch.commit();

  return { success: true, sections: sanitized };
}

export async function getLandingByVersionServer(
  version: "draft" | "published"
) {
  const snap = await getLandingRef().get();
  const base = snap.exists ? snap.data() || {} : {};

  const colSections = await readSectionsFromCol(version);
  const versionKey =
    version === "draft" ? "sectionsDraft" : "sectionsPublished";
  let sections = colSections.length
    ? colSections
    : base[versionKey] || base.sections || [];

  if (colSections.length) {
    const fromMain = base[versionKey] || base.sections || [];
    if (fromMain.length) {
      sections = mergeSectionsPreferImages(colSections, fromMain);
    }
  }

  sections = sections.map(normalizeSectionForRead);

  const heroKey = version === "draft" ? "heroDraft" : "heroPublished";
  const featuredKey =
    version === "draft"
      ? "featuredProductsDraft"
      : "featuredProductsPublished";

  return {
    id: "main",
    hero: base[heroKey] ?? base.hero ?? null,
    featuredProducts: base[featuredKey] ?? base.featuredProducts ?? [],
    categories: base.categories ?? [],
    benefits: base.benefits ?? [],
    testimonials: base.testimonials ?? [],
    brands: base.brands ?? [],
    sections,
  };
}

async function readDraftMeta() {
  const snap = await getLandingRef().get();
  const base = snap.exists ? snap.data() || {} : {};
  const sections = await readSectionsFromCol("draft");

  return {
    hero: base.heroDraft ?? base.hero ?? null,
    featuredProducts:
      base.featuredProductsDraft ?? base.featuredProducts ?? [],
    sections: sections.length
      ? sections
      : base.sectionsDraft ?? base.sections ?? [],
  };
}

export async function publishLandingServer(sections?: any[]) {
  let sectionsToPublish: any[] = [];

  if (sections?.length) {
    const saved = await saveLandingSectionsServer(sections, "draft");
    sectionsToPublish = saved.sections;
  }

  if (!sectionsToPublish.length) {
    const draft = await readDraftMeta();
    sectionsToPublish = draft.sections || [];
  }

  if (!sectionsToPublish.length) {
    throw new Error(
      "No hay secciones en borrador para publicar. Agrega secciones y guarda primero."
    );
  }

  await saveLandingSectionsServer(sectionsToPublish, "published");

  const draft = await readDraftMeta();

  await getLandingRef().set(
      cleanUndefinedDeep({
        heroPublished: draft.hero,
        featuredProductsPublished: draft.featuredProducts || [],
        hero: draft.hero,
        featuredProducts: draft.featuredProducts || [],
        sections: sectionsToPublish,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }),
      { merge: true }
    );

  return { success: true, sections: sectionsToPublish };
}

export async function patchLandingSectionImageServer(
  sectionId: string,
  imageUrl: string,
  options: {
    itemIndex?: number;
    fieldName?: string;
    version?: "draft" | "published";
    sectionFallback?: any;
    allSections?: any[];
  } = {}
) {
  if (!isPersistableImageUrl(imageUrl)) {
    throw new Error("URL de imagen inválida. Debe ser una URL de Firebase Storage.");
  }

  const version = options.version ?? "draft";
  const fieldName = options.fieldName ?? "image";
  const colName = version === "draft" ? "sectionsDraft" : "sectionsPublished";
  const landingRef = getLandingRef();
  const sectionsCol = landingRef.collection(colName);
  const sectionRef = sectionsCol.doc(sectionId);

  let section: any = null;
  const sectionSnap = await sectionRef.get();
  if (sectionSnap.exists) {
    section = { id: sectionId, ...sectionSnap.data() };
  }

  if (!section) {
    const mainSnap = await landingRef.get();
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

  let nextSections: any[];
  if (options.allSections?.length) {
    nextSections = prepareSectionsForSave(
      options.allSections.map((s) =>
        s.id === sectionId ? { ...s, props: updatedSection.props } : s
      )
    ).map(toFirestoreSection);
  } else {
    const colSnap = await sectionsCol.get();
    const fromCol = colSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const mergedSections = fromCol.some((s) => s.id === sectionId)
      ? fromCol.map((s) => (s.id === sectionId ? updatedSection : s))
      : [...fromCol, updatedSection];
    nextSections = prepareSectionsForSave(mergedSections).map(toFirestoreSection);
  }

  const firestore = admin.firestore();
  const batch = firestore.batch();
  const versionKey = version === "draft" ? "sectionsDraft" : "sectionsPublished";

  nextSections.forEach((s) => {
    batch.set(sectionsCol.doc(s.id), s);
  });

  batch.set(
    landingRef,
    cleanUndefinedDeep({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      sections: nextSections,
      [versionKey]: nextSections,
    }),
    { merge: true }
  );

  await batch.commit();

  return { success: true, section: updatedSection, sections: nextSections };
}
