import { SigIcon } from "@/components/sig-icon";
import { OpeningsRetry } from "./openings-retry";

type Strings = { title: string; text: string };

/**
 * Shown in "Open positions" instead of the role list when the openings API reports no open roles
 * ("empty") or cannot be verified ("unavailable"). There are deliberately no Apply buttons here:
 * only roles the API confirms as active accept online applications. Email is the alternative path.
 */
export function OpeningsNotice({ state, strings, cta, mailto, retryLabel, checkingLabel }: {
  state: "empty" | "unavailable";
  strings: Strings;
  cta: string;
  mailto: string;
  retryLabel?: string;
  checkingLabel?: string;
}) {
  return (
    <div id="car-openings-state" className="car-notice" data-state={state} role="region" aria-labelledby="car-openings-state-title">
      <SigIcon name={state === "empty" ? "search" : "clock"} className="car-notice-icon" />
      <h3 id="car-openings-state-title">{strings.title}</h3>
      <p>{strings.text}</p>
      <div className="car-notice-actions">
        <a href={mailto} className="car-cta">{cta}<span aria-hidden="true" className="car-cta-arrow">→</span></a>
        {state === "unavailable" && retryLabel && checkingLabel && (
          <OpeningsRetry label={retryLabel} checkingLabel={checkingLabel} />
        )}
      </div>
    </div>
  );
}
