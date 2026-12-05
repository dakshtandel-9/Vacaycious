import assert from "node:assert/strict";
import test from "node:test";
import { listProducts, offerOf, priceOf, regularPriceOf } from "../lib/catalog";
import { productSchema } from "../lib/catalog-schema";
import { defaultGuidePage, fillPrice, mediaUrl, sharedGuideSchema } from "../lib/guide-content";
import { defaultSharedGuideContent } from "../lib/shared-guide-content";

function editable() {
  const product = listProducts()[0];
  return { ...product, published: true, kind: "guide", pricePaise: regularPriceOf(product), offer: offerOf(product), page: defaultGuidePage(product) };
}

test("all existing guide editions can be opened and saved without content migration", () => {
  for (const product of listProducts()) {
    const result = productSchema.safeParse({ ...product, pricePaise: regularPriceOf(product), offer: offerOf(product), page: defaultGuidePage(product) });
    assert.equal(result.success, true, JSON.stringify(result.error?.issues));
  }
});

test("content validation rejects unsafe media URLs and unknown icon names", () => {
  for (const value of ["javascript:alert(1)", "//example.com/image.jpg", "data:image/svg+xml,abc", "https://user:password@example.com/image.jpg", "/\\example.com/image.jpg"]) assert.equal(mediaUrl.safeParse(value).success, false, value);
  for (const value of ["/assets/bali.jpg", "https://example.com/cover.webp"]) assert.equal(mediaUrl.safeParse(value).success, true);
  const product = editable();
  assert.equal(productSchema.safeParse({ ...product, page: { ...product.page, ribbon: { ...product.page.ribbon, items: [{ ...product.page.ribbon.items[0], icon: "<script>" }, ...product.page.ribbon.items.slice(1)] } } }).success, false);
});

test("hero highlights always retain four boxes and finished guides need a PDF", () => {
  const product = editable();
  assert.equal(productSchema.safeParse({ ...product, page: { ...product.page, ribbon: { ...product.page.ribbon, items: product.page.ribbon.items.slice(1) } } }).success, false);
  assert.equal(productSchema.safeParse({ ...product, pdf: "", sample: false }).success, false);
  assert.equal(productSchema.safeParse({ ...product, pdf: "", sample: true }).success, true);
});

test("custom product prices override the legacy launch price and expire at the exact deadline", () => {
  const product = { ...listProducts()[0], pricePaise: 79900, offer: { pricePaise: 49900, endsAt: 2000 } };
  assert.equal(priceOf(product, 1999), 49900);
  assert.equal(priceOf(product, 2000), 79900);
  assert.equal(priceOf({ ...product, offer: null }, 1000), 79900);
  assert.equal(productSchema.safeParse({ ...editable(), offer: { pricePaise: 99900, endsAt: 2000 } }).success, false);
});

test("per-product defaults do not share mutable cards or mockup settings", () => {
  const product = listProducts()[0];
  const a = defaultGuidePage(product), b = defaultGuidePage(product);
  a.ribbon.items[0].title = "Changed in editor";
  a.showcase.image = "/new-mockup.webp";
  assert.notEqual(a.ribbon.items[0].title, b.ribbon.items[0].title);
  assert.notEqual(a.showcase.image, b.showcase.image);
  assert.equal(fillPrice("Get the guide – {price}", "₹499"), "Get the guide – ₹499");
});

test("shared content preserves sample attribution and supports empty optional rails", () => {
  const result = sharedGuideSchema.parse(defaultSharedGuideContent);
  assert.equal(result.reviews.items.length, 10);
  assert.equal(result.reviews.items.filter((review) => review.sample).length, 7);
  assert.ok(result.videos.items.every((story) => story.preview));
  assert.ok(result.faq.items.every((faq) => !faq.answer.includes("Bali Travel Blueprint")));
  assert.equal(sharedGuideSchema.safeParse({ ...result, videos: { ...result.videos, items: [] }, reviews: { ...result.reviews, items: [] } }).success, true);
});
