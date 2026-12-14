import { allProducts } from "@/data/collections";
import { PIECES } from "@/data/home-kits";
import { LOOKBOOK } from "@/data/lookbook";

/**
 * Turns a stored order line into something readable. New lines use "<kit-slug>:<piece>"
 * (e.g. "spring-leaf:jersey"); older ones use the product ids from data/collections.
 */
export function describeItem(product: string): { name: string; kit?: string; price?: number } {
  const [slug, piece] = product.split(":");
  if (piece) {
    const kit = LOOKBOOK.find((k) => k.slug === slug);
    const p = PIECES.find((x) => x.id === piece);
    if (kit && p) return { name: p.label, kit: kit.name, price: p.price };
  }
  const old = allProducts.find((p) => p.id === product);
  return { name: old?.name ?? product, kit: old?.collectionName };
}
