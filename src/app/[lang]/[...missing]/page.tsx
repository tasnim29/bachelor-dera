import { notFound } from "next/navigation";

/** Any address without a page. */
export default function Missing() {
  notFound();
}
