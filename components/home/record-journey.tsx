import { getSite, getLocale } from "@/lib/i18n-server";
import { JourneyInteractive, type JourneyStageItem } from "./journey-interactive";

/** Employee Lifecycle: interactive Oracle Fusion HCM journey (glass stage tiles). */
export async function RecordJourney() {
  const { collections, home } = await getSite();
  const ar = (await getLocale()) === "ar";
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
      prevLabel={ar ? "المرحلة السابقة" : "Previous lifecycle stage"}
      nextLabel={ar ? "المرحلة التالية" : "Next lifecycle stage"}
      cta={journey.cta}
      stages={stages}
    />
  );
}

export default RecordJourney;
