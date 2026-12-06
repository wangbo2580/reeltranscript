import { SITE } from "@/lib/site";
import type { ToolStep, ToolFaq } from "@/lib/funnel-tools";

type ToolJsonLdInput = {
  slug: string;
  h1: string;
  h1Accent: string;
  steps: ToolStep[];
  faqs: ToolFaq[];
};

/**
 * JSON-LD for a /tools/[slug] page. Every node mirrors copy the visitor can see:
 * SoftwareApplication (the tool), BreadcrumbList (the visible breadcrumb),
 * HowTo (the "How It Works" sidebar steps), FAQPage (the FAQ section).
 *
 * HowTo note: Google stopped showing How-to rich results in September 2023, so
 * this node is not expected to change Google's SERP. It is kept because the
 * steps are visible page content and other crawlers still read schema.org.
 */
export function toolJsonLd({ slug, h1, h1Accent, steps, faqs }: ToolJsonLdInput) {
  const href = `/tools/${slug}`;
  const name = `${h1} ${h1Accent}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE.url}${href}#software`,
        name: `${name} — ReelTranscript`,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        url: `${SITE.url}${href}`,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE.url}${href}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "ReelTranscript",
            item: SITE.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Tools",
            item: `${SITE.url}/tools`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name,
            item: `${SITE.url}${href}`,
          },
        ],
      },
      {
        "@type": "HowTo",
        "@id": `${SITE.url}${href}#howto`,
        name: `How to use the ${name}`,
        step: steps.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.t,
          text: step.d,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE.url}${href}#faq`,
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}
