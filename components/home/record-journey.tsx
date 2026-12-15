import { getLocale, getSite } from "@/lib/i18n-server";
import { JourneyInteractive, type JourneyStageItem } from "./journey-interactive";

/** Employee Lifecycle: interactive Oracle Fusion HCM journey (Concept 2 editorial showcase). */
export async function RecordJourney() {
  const [{ collections, home }, locale] = await Promise.all([getSite(), getLocale()]);
  const { journey } = home;
  const services = collections.services.entries;

  const stages: JourneyStageItem[] = journey.stages.flatMap((stage) => {
    const service = services.find((s) => s.slug === stage.service);
    if (!service) return [];
    return [
      {
        id: stage.id,
        step: stage.step,
        service: stage.service,
        serviceShortTitle: service.shortTitle,
        // A stage can opt out of the button while its destination has no matching content.
        link: !("link" in stage && stage.link === false),
        record: stage.record,
        highlights: stage.highlights,
      },
    ];
  });

  return (
    <JourneyInteractive
      eyebrow={journey.eyebrow}
      title={journey.title}
      intro={journey.intro}
      recordLabel={journey.recordLabel}
      prevLabel={journey.prevLabel}
      nextLabel={journey.nextLabel}
      cta={journey.cta}
      arabic={locale === "ar"}
      stages={stages}
    />
  );
}

export default RecordJourney;
