import { ButtonLink, Eyebrow } from "@/components/ui";
import { getSite } from "@/lib/i18n-server";

export default async function NotFound() {
  const { ui } = await getSite();
  return (
    <section aria-labelledby="nf-title" className="site-container py-24 md:py-32">
      <Eyebrow className="mb-4">404</Eyebrow>
      <h1 id="nf-title" className="type-section">
        {ui.notFound.title}
      </h1>
      <p className="text-measure mt-4 text-lg">{ui.notFound.text}</p>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <ButtonLink href="/">{ui.notFound.home}</ButtonLink>
        <ButtonLink href="/contact" variant="text">
          {ui.notFound.contact}
        </ButtonLink>
      </div>
    </section>
  );
}
