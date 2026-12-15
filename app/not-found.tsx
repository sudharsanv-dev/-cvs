import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui";
import { getSite } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { ui } = await getSite();
  return { title: ui.notFound.title };
}

export default async function NotFound() {
  const { ui } = await getSite();
  return (
    <div className="sig-page">
      <PageIntro eyebrow="404" title={ui.notFound.title} lead={ui.notFound.text}>
        <div className="flex flex-wrap items-center gap-6 pb-[clamp(4rem,7vw,7rem)]">
          <ButtonLink href="/">{ui.notFound.home}</ButtonLink>
          <ButtonLink href="/contact" variant="text">
            {ui.notFound.contact}
          </ButtonLink>
        </div>
      </PageIntro>
    </div>
  );
}
