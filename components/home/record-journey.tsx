import { getSite, getLocale } from "@/lib/i18n-server";
import { JourneyInteractive, type JourneyStageItem } from "./journey-interactive";

/**
 * "Your People. One Connected Record." — interactive 6-room Oracle Fusion HCM
 * lifecycle floorplan framed by the Experience Layer and Data Layer.
 */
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

  const expService = services.find((s) => s.slug === journey.layers.experience.service);
  const dataService = services.find((s) => s.slug === journey.layers.data.service);

  return (
    <JourneyInteractive
      title={journey.title}
      intro={journey.intro}
      recordLabel={journey.recordLabel}
      prevLabel={ar ? "المرحلة السابقة" : "Previous lifecycle stage"}
      nextLabel={ar ? "المرحلة التالية" : "Next lifecycle stage"}
      cta={journey.cta}
      stages={stages}
      experienceLayer={{
        label: journey.layers.experience.label,
        service: journey.layers.experience.service,
        serviceShortTitle: expService?.shortTitle ?? "Redwood UI & VBS Extensions",
      }}
      dataLayer={{
        label: journey.layers.data.label,
        service: journey.layers.data.service,
        serviceShortTitle: dataService?.shortTitle ?? "HDL & BI Reporting",
      }}
    />
  );
}

export default RecordJourney;
