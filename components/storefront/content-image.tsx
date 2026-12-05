import Image, { type ImageProps } from "next/image";

/** Uploaded/hosted content loads directly; local assets retain Next's image optimisation. */
export function ContentImage(props: ImageProps) {
  return <Image {...props} alt={props.alt} unoptimized={typeof props.src === "string" && props.src.startsWith("https://") || props.unoptimized} />;
}
