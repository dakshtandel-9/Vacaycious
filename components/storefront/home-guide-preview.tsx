import Image from "next/image";

/** A single editorial image keeps the guide showcase calm and easy to scan. */
export function HomeGuidePreview() {
  return <figure className="hp-guide-art">
    <Image
      src="/assets/home/bali-planning-editorial.webp"
      alt="An editorial illustration of the Bali Travel Blueprint on a tablet beside an open travel guide, tropical photographs and a cup of coffee"
      width={1448}
      height={1086}
      sizes="(max-width: 900px) 100vw, 54vw"
    />
  </figure>;
}
