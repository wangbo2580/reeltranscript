import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { USE_CASES, getUseCase } from "@/content/use-cases";
import { safeJsonLd } from "@/lib/json-ld";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return USE_CASES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const useCase = getUseCase((await params).slug);
  if (!useCase) return {};
  const path = `/use-cases/${useCase.slug}`;
  return {
    title: useCase.title,
    description: useCase.description,
    alternates: { canonical: path },
    openGraph: { title: useCase.title, description: useCase.description, url: path },
    twitter: { card: "summary_large_image", title: useCase.title, description: useCase.description },
  };
}

export default async function UseCasePage({ params }: Params) {
  const useCase = getUseCase((await params).slug);
  if (!useCase) notFound();
  const path = `/use-cases/${useCase.slug}`;
  const related = useCase.related
    .map((slug) => getUseCase(slug))
    .filter((page): page is NonNullable<typeof page> => Boolean(page));
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: useCase.title,
        description: useCase.description,
        mainEntityOfPage: `https://reeltranscript.com${path}`,
      },
      {
        "@type": "FAQPage",
        mainEntity: useCase.faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <SeoLanding
        h1={useCase.h1}
        h1Accent={useCase.h1Accent}
        subhead={useCase.subhead}
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={path}
        toolMode={useCase.toolMode}
      >
        <p className="not-prose mb-4 text-[11px] font-bold uppercase tracking-[0.08em] text-irislight">
          {useCase.eyebrow}
        </p>
        <h2>{useCase.introHeading}</h2>
        <p>{useCase.intro}</p>

        <h2>{useCase.workflowHeading}</h2>
        <ol>
          {useCase.workflow.map((step) => <li key={step}>{step}</li>)}
        </ol>

        <h2>{useCase.outputHeading}</h2>
        <ul>
          {useCase.outputs.map((output) => <li key={output}>{output}</li>)}
        </ul>

        <h2>{useCase.guardrailHeading}</h2>
        <p>{useCase.guardrail}</p>

        {useCase.actionLinks?.length ? (
          <>
            <h2>Continue the agency workflow</h2>
            <div className="not-prose grid gap-3 sm:grid-cols-2">
              {useCase.actionLinks.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="rounded-xl border border-iris/25 bg-overlay p-4 transition-colors hover:border-iris"
                >
                  <span className="block text-sm font-semibold text-ink">{action.title}</span>
                  <span className="mt-1 block text-xs leading-5 text-muted">{action.description}</span>
                </Link>
              ))}
            </div>
          </>
        ) : null}

        <h2>Frequently asked questions</h2>
        {useCase.faqs.map((item) => (
          <div key={item.q}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}

        <h2>Related TikTok transcript workflows</h2>
        <div className="not-prose grid gap-3 sm:grid-cols-2">
          {related.map((page) => (
            <Link
              key={page.slug}
              href={`/use-cases/${page.slug}`}
              className="rounded-xl border border-line bg-canvas/40 p-4 transition-colors hover:border-iris"
            >
              <span className="block text-sm font-semibold text-ink">{page.h1} {page.h1Accent}</span>
              <span className="mt-1 block text-xs leading-5 text-muted">{page.description}</span>
            </Link>
          ))}
        </div>
      </SeoLanding>
    </>
  );
}
