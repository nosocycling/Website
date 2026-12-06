import type { InputHTMLAttributes, ReactNode } from "react";

export function Field({
  label,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex flex-col gap-2 text-xs font-bold uppercase tracking-widest">
      {label}
      <input
        {...props}
        className={`border-b-2 border-current bg-transparent py-3 text-lg font-normal normal-case tracking-normal outline-none placeholder:opacity-30 focus:border-[var(--accent)] ${className}`}
      />
    </label>
  );
}

export function Button({ children, pending }: { children: ReactNode; pending?: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="bg-foreground px-6 py-4 text-sm font-black uppercase tracking-widest text-background transition hover:bg-[var(--accent)] hover:text-black disabled:opacity-50"
    >
      {pending ? "…" : children}
    </button>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="border-l-4 border-red-500 pl-3 text-sm">{children}</p>;
}

export function PageShell({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.3em] opacity-60">{kicker}</p>
        <h1 className="text-5xl font-black uppercase leading-none tracking-tight sm:text-6xl">{title}</h1>
      </header>
      {children}
    </div>
  );
}

export function NotConfigured() {
  return (
    <p className="border-2 border-dashed border-current p-4 text-sm opacity-70">
      Der Community-Login ist noch nicht mit Supabase verbunden. Trag die Keys in <code>.env.local</code> (lokal)
      bzw. in Vercel ein, siehe <code>docs/SETUP.md</code>.
    </p>
  );
}
