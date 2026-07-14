import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { LONGTAIL_PAGES } from "@/lib/longtail-pages";

// Only slugs in generateStaticParams are pre-rendered; anything else → 404.
export const dynamicParams = false;

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return LONGTAIL_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = LONGTAIL_PAGES.find((p) => p.slug === slug);
  if (!page) return {};
  return {
    title: page.meta.title,
    description: page.meta.description,
    alternates: { canonical: `/${page.slug}` },
    // These long-tail experiments stay available for QA but remain out of the
    // index until their specific promise is verified with real source URLs.
    robots: { index: false, follow: true },
    openGraph: {
      title: `${page.meta.title} | ReelTranscript`,
      description: page.meta.description,
      url: `/${page.slug}`,
    },
  };
}

export default async function LongtailPage({ params }: Params) {
  const { slug } = await params;
  const page = LONGTAIL_PAGES.find((p) => p.slug === slug);
  if (!page) notFound();

  return (
    <SeoLanding
      h1={page.hero.h1}
      h1Accent={page.hero.h1Accent}
      subhead={page.hero.subhead}
      placeholder={page.hero.placeholder}
      platform={page.platform}
      currentSlug={`/${page.slug}`}
    >
      {page.sections.map((s) => (
        <div key={s.heading}>
          <h2>{s.heading}</h2>
          {s.body && <p>{s.body}</p>}
          {s.items && (
            <ul>
              {s.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </SeoLanding>
  );
}
