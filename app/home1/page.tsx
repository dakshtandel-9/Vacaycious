import { permanentRedirect } from "next/navigation";

// /home1 was the preview of the destination-scenes homepage; it is now the homepage itself.
export default function Home1() {
  permanentRedirect("/");
}
