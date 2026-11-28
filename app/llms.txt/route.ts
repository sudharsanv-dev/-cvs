import { brand, collections, hasDetailPage, offices, primaryNav } from "@/content/site";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-static";

/**
 * /llms.txt (llmstxt.org): a plain Markdown map of the public site for AI assistants and answer
 * engines. Built from the same English content as the pages, so it never drifts from the site.
 */
export function GET() {
  const url = siteUrl();
  const section = (key: keyof typeof collections) => {
    const c = collections[key];
    const lines = c.entries
      .filter(hasDetailPage)
      .map((e) => `- [${e.title}](${url}/${key}/${e.slug}): ${e.description}`);
    const heading = primaryNav.find((n) => n.href === `/${key}`)?.label ?? c.title;
    return [`## ${heading}`, "", `${c.description} ([overview](${url}/${key}))`, "", ...lines].join("\n");
  };
  const body = [
    `# ${brand.name}`,
    "",
    `> ${brand.positioning}`,
    "",
    `${brand.name} is an ${brand.partnerLabel} delivering Oracle Fusion HCM implementation, payroll, talent, time and absence, Redwood UI and integration services.`,
    "",
    section("services"),
    "",
    section("industries"),
    "",
    section("case-studies"),
    "",
    "## Company",
    "",
    `- [About and leadership](${url}/about)`,
    `- [Careers](${url}/careers)`,
    `- [Contact](${url}/contact): ${brand.email}, ${brand.phone}`,
    ...offices.map((o) => `- ${o.label}: ${o.locality}, ${o.region} ${o.postalCode}, India`),
    "",
    "## Optional",
    "",
    `- [Privacy notice](${url}/privacy)`,
    `- [Terms of use](${url}/terms)`,
    `- [Accessibility](${url}/accessibility)`,
    `- [Arabic version of this site](${url}/ar): every page is also available under /ar/`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
