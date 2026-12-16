import { notFound } from "next/navigation";

/** Any address without a page: shows `not-found.tsx` inside the site's layout. */
export default function UnknownPage() {
  notFound();
}
