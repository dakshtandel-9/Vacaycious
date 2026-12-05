export type ProductView = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  region: string;
  image: string;
  mockup?: string;
  sample: boolean;
  pricePaise: number;
  /** The price once any launch offer has ended. Equal to pricePaise otherwise. */
  regularPaise: number;
  pdf?: string;
  coaching?: boolean;
  kind?: "guide" | "package";
  published?: boolean;
  page?: import("../../lib/guide-content").GuidePageContent;
  offer?: { pricePaise: number; endsAt: number } | null;
};
