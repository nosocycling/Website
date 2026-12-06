import Link from "next/link";

const links = [
  { href: "/members", label: "Mein Bereich" },
  { href: "/members/kit-builder", label: "Kit Builder" },
  { href: "/members/order", label: "Bestellen" },
];

export default function MembersLayout({ children }: LayoutProps<"/members">) {
  return (
    <>
      <nav className="border-b border-foreground/10 bg-foreground/[0.03]">
        <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-5 py-3 text-xs font-bold uppercase tracking-widest">
          <span className="text-[var(--accent)]">Members</span>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap text-foreground/60 hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
      {children}
    </>
  );
}
