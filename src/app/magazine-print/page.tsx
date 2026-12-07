import { notFound } from "next/navigation";
import { buildPages } from "@/components/brochure/pages";

// One magazine page alone, full size, for scripts/render_magazine_pages.py to photograph.
// Only in development: the site itself uses the finished pictures in public/brochure/pages.
export const metadata = { robots: { index: false } };

const PRINT_W = 683;
const PRINT_H = 1024;

export default async function MagazinePrint({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { page } = await searchParams;
  const pages = buildPages();
  const p = pages[Number(page)];
  if (!p) notFound();
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2147483647, background: "#f6f1e7" }}>
      <style>{"nextjs-portal{display:none!important}"}</style>
      <div style={{ position: "relative", width: PRINT_W, height: PRINT_H, overflow: "hidden", containerType: "size", background: "#f6f1e7" }}>
        {p.node}
      </div>
    </div>
  );
}
