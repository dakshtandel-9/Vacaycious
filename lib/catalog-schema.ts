import { z } from "zod";
import { guidePageSchema, mediaUrl } from "./guide-content";

export const productSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9-]{1,60}$/, "Use letters, numbers and hyphens for the product ID."),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens in the page URL."),
  title: z.string().trim().min(1).max(180),
  subtitle: z.string().trim().max(240),
  description: z.string().trim().max(3000),
  region: z.string().trim().min(1).max(100),
  image: mediaUrl.refine(Boolean, "Choose a catalog image."),
  mockup: mediaUrl.optional(),
  sample: z.boolean(),
  kind: z.enum(["guide", "package"]).default("guide"),
  published: z.boolean().default(true),
  pdf: mediaUrl.optional(),
  pricePaise: z.number().int().min(100).max(100000000),
  offer: z.object({ pricePaise: z.number().int().min(100), endsAt: z.number().int().positive() }).nullable(),
  page: guidePageSchema,
}).superRefine((product, ctx) => {
  if (product.offer && product.offer.pricePaise >= product.pricePaise) ctx.addIssue({ code: "custom", path: ["offer", "pricePaise"], message: "Offer price must be lower than the regular price." });
  if (!product.sample && !product.pdf) ctx.addIssue({ code: "custom", path: ["pdf"], message: "Add the finished PDF, or mark this as a sample workbook." });
  for (const section of ["hero", "showcase", "offer", "cta"] as const) {
    if (product.page[section].enabled && !product.page[section].image) ctx.addIssue({ code: "custom", path: ["page", section, "image"], message: "Choose an image for this section." });
  }
  if (product.page.places.mode === "images" && product.page.places.items.some((item) => !item.image)) ctx.addIssue({ code: "custom", path: ["page", "places", "items"], message: "Every destination card needs an image in image mode." });
});
export type EditableProduct = z.infer<typeof productSchema>;
