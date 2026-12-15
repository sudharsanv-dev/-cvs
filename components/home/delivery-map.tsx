"use client";

import { useState } from "react";

type MapLocation = {
  id: "usa" | "middle-east" | "australia" | "chennai" | "madurai";
  kind: "region" | "hub";
  label: string;
  focusX: number;
  focusY: number;
  arcPath?: string;
  detail: string;
};

const WORLD_LAND_PATH =
  "M24 56L40 72L55 79L86 71L108 86L121 101L121 122L130 140L141 148L152 168L163 179L183 191L203 200L214 209L223 209L212 205L209 192L201 189L203 174L195 176L180 173L181 160L196 154L212 153L218 165L216 149L228 137L231 123L240 119L251 113L262 107L273 93L262 82L254 71L223 64L223 93L214 93L203 82L187 75L187 58L214 47L183 42L141 47L97 44L51 41L29 48Z " +
  "M276 50L298 71L320 50L350 33L355 15L317 9L273 15L245 28L280 44Z " +
  "M208 173L220 170L230 178L218 176Z " +
  "M223 208L231 203L245 204L258 204L278 219L287 230L302 240L317 248L311 270L306 289L289 302L278 321L267 334L251 345L247 367L242 380L231 372L231 340L238 313L240 281L225 264L216 246L220 227Z " +
  "M381 98L391 95L398 91L390 82L383 75L381 85Z " +
  "M374 128L375 117L390 115L385 103L399 95L413 87L413 79L418 78L421 82L406 71L408 63L425 50L450 42L465 47L487 52L491 60L522 47L549 36L604 28L637 28L692 42L751 46L787 55L754 71L749 85L738 95L707 87L694 109L679 122L679 138L672 130L663 125L654 127L663 133L659 149L661 162L646 173L632 179L635 197L624 205L615 197L623 229L615 216L610 189L602 189L593 173L582 179L571 197L565 210L555 181L546 172L542 165L520 164L508 164L500 152L519 162L526 172L511 188L490 198L480 174L470 153L466 148L474 133L454 133L452 122L447 130L443 134L436 125L425 111L430 127L421 122L414 114L403 117L394 130L382 136Z " +
  "M382 136L418 133L421 144L439 149L466 148L480 174L489 199L507 201L494 227L483 246L483 273L472 297L456 321L435 324L425 291L421 259L414 221L399 216L377 220L361 203L356 193L359 173L372 152Z " +
  "M504 264L505 281L498 299L490 297L494 275Z " +
  "M681 146L692 141L703 136L705 122L714 114L705 111L701 127L685 141Z " +
  "M659 184L672 208L663 216L659 195Z " +
  "M606 219L626 248L646 254L648 232L628 235Z " +
  "M637 230L654 219L654 240L639 240Z " +
  "M683 238L705 238L721 256L698 254Z " +
  "M778 326L787 334L773 350L762 356L773 340Z";

const REGION_PATHS: Record<"usa" | "middle-east" | "australia", { d: string; labelX: number; labelY: number }> = {
  usa: {
    d: "M120 102L124 119L129 140L137 145L150 148L163 153L180 162L185 154L198 154L212 154L218 165L218 149L228 138L231 123L240 120L247 111L238 111L227 115L212 118L209 107L196 103L185 101L152 101L124 101Z",
    labelX: 180,
    labelY: 131,
  },
  "middle-east": {
    d: "M470 148L474 133L483 133L493 133L500 152L508 164L519 162L526 172L511 188L494 198L490 198L487 188L480 174L471 153L466 149Z",
    labelX: 496,
    labelY: 164,
  },
  australia: {
    d: "M645 291L648 324L663 323L679 318L694 326L700 326L705 335L717 337L725 333L733 308L726 293L715 278L708 261L706 266L695 265L683 264L679 271L664 280L656 287Z M713 342L721 342L719 349L715 347Z",
    labelX: 690,
    labelY: 304,
  },
};

export function DeliveryMap({ arabic }: { arabic: boolean }) {
  const [active, setActive] = useState(3);
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? active;

  const locations: readonly MapLocation[] = [
    {
      id: "usa",
      kind: "region",
      label: arabic ? "الولايات المتحدة" : "USA",
      focusX: 180,
      focusY: 129,
      arcPath: "M569 201 Q370 28 180 129",
      detail: arabic
        ? "منطقة مخدومة: تنفيذ ودعم Oracle Fusion HCM للعملاء في الولايات المتحدة."
        : "Region served: 24/7 Oracle Fusion HCM delivery and support for USA clients.",
    },
    {
      id: "middle-east",
      kind: "region",
      label: arabic ? "الشرق الأوسط" : "Middle East",
      focusX: 496,
      focusY: 164,
      arcPath: "M569 201 Q532 162 496 164",
      detail: arabic
        ? "منطقة مخدومة: تنفيذ ودعم Oracle Fusion HCM للعملاء في الشرق الأوسط."
        : "Region served: Oracle Fusion HCM delivery and support for Middle East clients.",
    },
    {
      id: "australia",
      kind: "region",
      label: arabic ? "أستراليا" : "Australia",
      focusX: 690,
      focusY: 300,
      arcPath: "M569 201 Q646 226 690 300",
      detail: arabic
        ? "منطقة مخدومة: دعم وتنفيذ حلول Oracle Fusion HCM لعملائنا في أستراليا."
        : "Region served: Oracle Fusion HCM implementation and support serving Australia.",
    },
    {
      id: "chennai",
      kind: "hub",
      label: arabic ? "تشيناي" : "Chennai",
      focusX: 571,
      focusY: 197,
      detail: arabic ? "مركز تنفيذ هندي: تشيناي (باليكاراناي)." : "Delivery hub: Pallikaranai, Chennai.",
    },
    {
      id: "madurai",
      kind: "hub",
      label: arabic ? "مادوراي" : "Madurai",
      focusX: 567,
      focusY: 205,
      detail: arabic ? "مركز تنفيذ هندي: المكتب المسجل ومركز التطوير الخارجي في مادوراي." : "Delivery hub: Registered office and offshore development centre in Madurai.",
    },
  ];

  const selected = locations[shown] ?? locations[3];
  const regionsLabel = arabic ? "المناطق المخدومة" : "Regions served";
  const hubsLegend = arabic ? "مراكز التنفيذ" : "Delivery hubs";
  const hubCalloutText = arabic ? "تشيناي · مادوراي" : "Chennai · Madurai";
  const hubHighlighted = selected.kind === "hub";
  const accentColor = hubHighlighted ? "#FBBF24" : "#56B8FF";

  return (
    <div className="delivery-art" role="region" aria-label={regionsLabel}>
      <div className="delivery-map-header">
        <span className="delivery-map-heading">{regionsLabel}</span>
        <div className="delivery-map-legend" aria-hidden="true">
          <span className="legend-item">
            <span className="legend-dot legend-dot-hub" />
            <span>{hubsLegend}</span>
          </span>
          <span className="legend-item">
            <span className="legend-swatch-region" />
            <span>{regionsLabel}</span>
          </span>
        </div>
      </div>

      <p className="sr-only">
        {arabic
          ? "خريطة الحضور العالمي: مراكز التنفيذ في تشيناي ومادوراي بالهند، والمناطق المخدومة تشمل الولايات المتحدة والشرق الأوسط وأستراليا."
          : "Global presence map: Delivery hubs in Chennai and Madurai, India; regions served include USA, Middle East, and Australia."}
      </p>

      <svg viewBox="0 0 800 375" aria-hidden="true" className="delivery-world">
        <g fill="#234365" stroke="#0B1C32" strokeWidth="1" strokeLinejoin="round">
          <path d={WORLD_LAND_PATH} />
        </g>

        {(["usa", "middle-east", "australia"] as const).map((regionKey) => {
          const regionLoc = locations.find((l) => l.id === regionKey)!;
          const isSelectedRegion = selected.id === regionKey;
          const meta = REGION_PATHS[regionKey];
          return (
            <g key={regionKey} className="delivery-region-group" data-selected={isSelectedRegion ? "true" : undefined}>
              <path
                d={meta.d}
                fill={isSelectedRegion ? "#1D6FD8" : "#12488C"}
                fillOpacity={isSelectedRegion ? 0.92 : 0.72}
                stroke={isSelectedRegion ? "#7CC4FF" : "#3898EC"}
                strokeWidth={isSelectedRegion ? 2 : 1.35}
                strokeLinejoin="round"
              />
              <text
                x={meta.labelX}
                y={regionKey === "middle-east" && !arabic ? meta.labelY - 5 : meta.labelY}
                textAnchor="middle"
                fill={isSelectedRegion ? "#FFFFFF" : "#E0F2FE"}
                fontSize={arabic ? 12 : regionKey === "middle-east" ? 10.5 : 13}
                fontWeight="700"
                stroke="#071930"
                strokeWidth="3.5"
                paintOrder="stroke"
              >
                {regionKey === "middle-east" && !arabic ? (
                  <>
                    <tspan x={meta.labelX} dy="0">Middle</tspan>
                    <tspan x={meta.labelX} dy="11">East</tspan>
                  </>
                ) : (
                  regionLoc.label
                )}
              </text>
            </g>
          );
        })}

        <g fill="none" strokeLinecap="round">
          {locations
            .filter((loc): loc is MapLocation & { arcPath: string } => Boolean(loc.arcPath))
            .map((loc) => {
              const emphasized = selected.id === loc.id || hubHighlighted;
              return (
                <path
                  key={loc.id}
                  className="delivery-route"
                  d={loc.arcPath}
                  stroke={selected.id === loc.id ? "#7CC4FF" : "#56B8FF"}
                  strokeWidth={selected.id === loc.id ? 2 : 1.25}
                  opacity={emphasized ? 0.92 : 0.22}
                />
              );
            })}
        </g>

        <circle
          className="delivery-pulse"
          cx={selected.focusX}
          cy={selected.focusY}
          r={hubHighlighted ? 11 : 17}
          stroke={accentColor}
          fill="none"
          strokeWidth="1.6"
        />
        <circle
          cx={selected.focusX}
          cy={selected.focusY}
          r={hubHighlighted ? 8 : 13}
          stroke={accentColor}
          fill={hubHighlighted ? "rgb(251 191 36 / .22)" : "rgb(86 184 255 / .18)"}
          strokeWidth="1.5"
        />

        <g className="delivery-india-hub">
          <circle cx="569" cy="201" r="6" fill="#FBBF24" stroke="#081321" strokeWidth="1.75" />
          <circle cx={selected.id === "madurai" ? 567 : 571} cy={selected.id === "madurai" ? 205 : 197} r="2.2" fill="#FEF3C7" />
          <line x1="575" y1="201" x2="585" y2="201" stroke="rgb(251 191 36 / .65)" strokeWidth="1.25" />
          <rect
            x="585"
            y="188"
            width="134"
            height="25"
            rx="12.5"
            fill="#0A192E"
            stroke={hubHighlighted ? "#FBBF24" : "rgb(148 163 184 / .48)"}
            strokeWidth={hubHighlighted ? 1.4 : 1}
          />
          <text
            x="652"
            y="204.5"
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="600"
          >
            {hubCalloutText}
          </text>
        </g>
      </svg>

      <div className="location-options">
        {locations.map((place, i) => (
          <button
            key={place.id}
            type="button"
            aria-pressed={i === active}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setPreview(i);
            }}
            onPointerLeave={() => setPreview(null)}
            onFocus={() => setPreview(i)}
            onBlur={() => setPreview(null)}
            onClick={() => setActive(i)}
          >
            {place.label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="delivery-live-detail">{selected.detail}</p>
    </div>
  );
}
