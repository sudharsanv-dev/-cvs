"use client";

import { useState } from "react";

export function DeliveryMap({ arabic }: { arabic: boolean }) {
  const [active, setActive] = useState(2);
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? active;
  const locations = [
    { label: arabic ? "الولايات المتحدة" : "USA", x: 114, y: 106, detail: arabic ? "دعم فني للعملاء على مدار الساعة" : "Round-the-clock technical support for US clients." },
    { label: arabic ? "الشرق الأوسط" : "Middle East", x: 371, y: 129, detail: arabic ? "دعم فني للعملاء على مدار الساعة" : "Round-the-clock technical support for Middle East clients." },
    { label: arabic ? "تشيناي" : "Chennai", x: 434, y: 150, detail: arabic ? "مركز تقديم الخدمات في باليكاراناي" : "Delivery center in Pallikaranai, Chennai." },
    { label: arabic ? "مادوراي" : "Madurai", x: 430, y: 157, detail: arabic ? "المكتب المسجل ومركز التطوير الخارجي" : "Registered office and offshore development centre in Madurai." },
  ];
  const selected = locations[shown];
  return (
    <div className="delivery-art">
      <svg viewBox="0 0 600 300" aria-hidden="true" className="delivery-world">
        <defs>
          <pattern id="land-dots" width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.65" fill="#56b8ff" opacity=".54" />
          </pattern>
        </defs>
        <g fill="url(#land-dots)">
          <path d="M9 49L44 33 94 38 132 21 171 30 140 53 151 67 177 53 203 78 168 90 149 111 150 128 131 118 113 126 141 151 158 161 130 149 105 134 77 99 70 74 51 58 16 74 31 56Z M161 20L211 8 248 19 203 48 190 63Z M153 154L182 150 202 161 214 178 244 189 231 216 214 224 199 252 182 279 166 273 174 223 153 207 141 180Z" />
          <path d="M270 108L286 86 302 80 317 55 335 45 326 75 343 62 361 43 399 50 433 31 495 38 516 28 586 48 542 65 525 90 506 86 512 108 487 122 464 120 474 151 461 162 450 134 438 144 429 164 407 132 385 126 396 144 374 156 358 126 340 116 336 98 321 103 300 94 284 111Z M271 116L311 110 337 122 355 159 380 155 354 185 351 212 320 247 303 243 292 198 293 178 262 175 248 151Z M367 201L377 190 373 215 364 224Z M531 83L535 100 520 113Z M451 164L480 184 500 175 528 189 489 191 468 184Z M492 217L529 198 541 207 550 193 565 234 550 254 531 239 492 246Z M588 239L576 266 565 271Z" />
        </g>
        <g fill="none" stroke="#56b8ff" strokeWidth="1.4">
          {locations.slice(0, 2).map((place, i) => (
            <path key={place.label} className="delivery-route" opacity={shown < 2 && shown !== i ? .25 : 1}
              d={`M${place.x} ${place.y} Q${i ? "405 98" : "284 -30"} ${shown === 3 ? "430 157" : "434 150"}`} />
          ))}
        </g>
        {locations.map(place => <circle key={place.label} cx={place.x} cy={place.y} r="3" fill="white" />)}
        <circle className="delivery-pulse" cx={selected.x} cy={selected.y} r="14" stroke="#56b8ff" fill="none" strokeWidth="1.5" />
        <circle cx={selected.x} cy={selected.y} r="12" stroke="#56b8ff" fill="#38a8ff44" strokeWidth="2" />
        <text x={selected.x} y={selected.y - 21} textAnchor="middle" fill="white" fontSize="18" fontWeight="600" stroke="#06162b" strokeWidth="5" paintOrder="stroke">{selected.label}</text>
      </svg>
      <div className="location-options">
        {locations.map((place, i) => (
          <button key={place.label} type="button" aria-pressed={i === active}
            onPointerEnter={event => { if (event.pointerType === "mouse") setPreview(i); }}
            onPointerLeave={() => setPreview(null)} onFocus={() => setPreview(null)}
            onClick={() => setActive(i)}>
            {place.label}
          </button>
        ))}
      </div>
      <p aria-live="polite">{selected.detail}</p>
    </div>
  );
}
