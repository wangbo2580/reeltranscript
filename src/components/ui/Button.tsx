import Link from "next/link";

type Variant = "primary" | "ghost";

const base =
  "inline-flex min-h-11 items-center justify-center rounded-lg font-semibold transition-colors whitespace-nowrap";

const variants: Record<Variant, string> = {
  primary:
    "bg-iris text-white border border-irislight/35 px-6 py-3 text-[15px] hover:bg-irisdeep",
  ghost:
    "bg-transparent text-muted border border-line px-5 py-2.5 text-sm font-medium hover:border-iris hover:text-body",
};

type Props = {
  href: string;
  variant?: Variant;
  children: React.ReactNode;
  className?: string;
};

// Static, server-safe CTA link. Interactive CTAs (with analytics) live inside
// their own client sections.
export function Button({ href, variant = "primary", children, className = "" }: Props) {
  const cls = `${base} ${variants[variant]} ${className}`;
  const isInternal = href.startsWith("/") && !href.startsWith("/#");
  if (isInternal) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={cls}>
      {children}
    </a>
  );
}
