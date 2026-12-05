import { GuideLanding } from "./guide-landing";
import type { ProductView } from "./types";

/** Every catalog guide uses the same product detail layout. */
export function ProductDetail({ product, shared }: { product: ProductView; shared: import("../../lib/guide-content").SharedGuideContent }) {
  return <GuideLanding product={product} shared={shared} />;
}
