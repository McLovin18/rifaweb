/**
 * Normaliza props de sección hero para render público/editor.
 * Une imagen de props.image con props.items[].image para que siempre se muestre.
 */
export function normalizeHeroSectionProps(
  props: Record<string, any> = {}
): Record<string, any> {
  const { items: rawItems, device, ...baseProps } = props;
  const items = Array.isArray(rawItems) ? rawItems : [];
  const topImage = baseProps.image ?? null;

  if (!items.length) {
    return device !== undefined
      ? { ...baseProps, image: topImage, device }
      : { ...baseProps, image: topImage };
  }

  const mergedItems = items.map((item) => ({
    ...baseProps,
    ...item,
    image: item?.image ?? topImage ?? null,
  }));

  const resolvedImage =
    topImage ?? mergedItems.find((item) => item?.image)?.image ?? null;

  return device !== undefined
    ? { ...baseProps, image: resolvedImage, items: mergedItems, device }
    : { ...baseProps, image: resolvedImage, items: mergedItems };
}
