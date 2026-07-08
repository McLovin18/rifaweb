import { Timestamp } from "@firebase/firestore";
import { normalizeHeroSectionProps } from "./landing-hero-utils";

/** URL persistible en Firestore (no blob: ni data:). */
export const isPersistableImageUrl = (url: unknown): url is string =>
  typeof url === "string" &&
  url.length > 0 &&
  !url.startsWith("blob:") &&
  !url.startsWith("data:") &&
  (url.startsWith("https://") || url.startsWith("http://"));

/** Extrae URL de imagen principal de una sección (hero, banner, etc.). */
export const getSectionImageUrl = (section: any): string | null => {
  if (!section?.props) return null;
  const props = section.props;
  if (typeof props.image === "string" && props.image) return props.image;
  if (typeof props.backgroundImage === "string" && props.backgroundImage) {
    return props.backgroundImage;
  }
  if (Array.isArray(props.items)) {
    const found = props.items.find(
      (item: any) => typeof item?.image === "string" && item.image
    );
    if (found?.image) return found.image;
  }
  return null;
};

/** Copia URLs de imagen de `source` a `section` si faltan en destino. */
export const mergeImageIntoSection = (section: any, source: any): any => {
  if (!section || !source) return section;

  const srcProps = source.props ?? source;
  const srcUrl = getSectionImageUrl(source);
  if (!srcUrl || getSectionImageUrl(section)) return section;

  const props = { ...(section.props || {}) };

  if (!props.image && srcProps.image) props.image = srcProps.image;
  if (!props.backgroundImage && srcProps.backgroundImage) {
    props.backgroundImage = srcProps.backgroundImage;
  }

  if (Array.isArray(srcProps.items)) {
    const items = Array.isArray(props.items) ? [...props.items] : [];
    srcProps.items.forEach((srcItem: any, i: number) => {
      if (!srcItem?.image) return;
      items[i] = { ...(items[i] || {}), image: srcItem.image };
    });
    props.items = items;
  }

  if (section.type === "hero") {
    return { ...section, props: normalizeHeroSectionProps(props) };
  }
  return { ...section, props };
};

/** Al guardar: no borrar imágenes ya persistidas si el estado en memoria llegó sin URL. */
export const mergeSectionImagesPreferStored = (
  incoming: any,
  stored: any
): any => mergeImageIntoSection(incoming, stored);

/** Al leer, fusiona imágenes entre subcolección y doc main sin perder otros campos. */
export const mergeSectionsPreferImages = (primary: any[], fallback: any[]) => {
  const byId = new Map<string, any>();

  for (const section of primary) {
    if (section?.id) byId.set(section.id, section);
  }

  for (const section of fallback) {
    if (!section?.id) continue;
    const existing = byId.get(section.id);
    if (!existing) {
      byId.set(section.id, section);
      continue;
    }
    byId.set(section.id, mergeSectionImagesPreferStored(existing, section));
  }

  return Array.from(byId.values()).sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
};

/** Antes de guardar: preserva imágenes ya en Firestore para cada sección. */
export const mergeSectionsWithStoredImages = (
  incoming: any[],
  storedById: Map<string, any>
) =>
  (incoming || []).map((section) => {
    const stored = storedById.get(section.id);
    return stored ? mergeSectionImagesPreferStored(section, stored) : section;
  });

export const normalizeSectionForRead = (section: any) => {
  if (!section) return section;
  if (section.type === "hero" && section.props) {
    return {
      ...section,
      props: normalizeHeroSectionProps(section.props as Record<string, any>),
    };
  }
  return section;
};

/** Firestore rechaza campos `undefined`; limpiamos antes de guardar. */
export const cleanUndefinedDeep = (value: any): any => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (value instanceof Timestamp) return value;
  if (value && typeof value === "object" && value.constructor?.name === "Timestamp") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(cleanUndefinedDeep);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, cleanUndefinedDeep(v)])
    );
  }
  return value;
};

export const prepareSectionsForSave = (sections: any[]) =>
  (sections || [])
    .filter((section) => section && section.id)
    .map((section, index) => {
      let props = section.props;
      if (section.type === "hero" && props && typeof props === "object") {
        props = normalizeHeroSectionProps(props);
      }
      return cleanUndefinedDeep({
        ...section,
        ...(props !== undefined ? { props } : {}),
        order: section.order ?? index + 1,
      });
    });
