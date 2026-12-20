import type { ReactNode, SVGProps } from "react";

/**
 * EasyPro-ийн ангиллын custom icon-ууд (64×64, duotone).
 * Өнгө: брэнд хөх, зөөлөн цэнхэр дэвсгэр, шаргал accent.
 */
const NAVY = "#183E95";
const SOFT = "#E6ECF8";
const LIGHT = "#FFFFFF";
const CREAM = "#F6EEDF";
const ACCENT = "#F2B33D";
const GREEN = "#3BAA6E";

const ICONS: Record<string, ReactNode> = {
  land: (
    <>
      {/* талбай (изометр) */}
      <path d="M6 42 L30 32 L58 40 L34 52 Z" fill={CREAM} />
      <path
        d="M6 42 L30 32 L58 40 L34 52 Z"
        fill="none"
        stroke={NAVY}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeDasharray="4 3"
      />
      {/* хилийн гадас */}
      <rect x="4.5" y="37" width="3" height="7" rx="1" fill={NAVY} />
      <rect x="56.5" y="35" width="3" height="7" rx="1" fill={NAVY} />
      <rect x="32.5" y="47" width="3" height="7" rx="1" fill={NAVY} />
      {/* мод */}
      <rect x="47" y="30" width="2.4" height="8" rx="1" fill={NAVY} />
      <circle cx="48.2" cy="27" r="5.5" fill={GREEN} />
      {/* байршлын пин */}
      <path
        d="M28 8c-6.1 0-11 4.8-11 10.8C17 27 28 38 28 38s11-11 11-19.2C39 12.8 34.1 8 28 8Z"
        fill={NAVY}
      />
      <circle cx="28" cy="18.6" r="4.2" fill={ACCENT} />
    </>
  ),
  apartment: (
    <>
      {/* арын байр */}
      <rect x="34" y="20" width="20" height="36" rx="2" fill={SOFT} />
      <rect x="34" y="20" width="20" height="36" rx="2" fill="none" stroke={NAVY} strokeWidth="2" />
      {[26, 34, 42].map((y) =>
        [38.5, 46].map((x) => (
          <rect key={`b${x}-${y}`} x={x} y={y} width="4" height="4" rx="0.8" fill={NAVY} />
        )),
      )}
      {/* урд байр */}
      <rect x="10" y="8" width="26" height="48" rx="2.5" fill={NAVY} />
      <rect x="8" y="6" width="30" height="4" rx="1.5" fill={NAVY} />
      {[14, 22, 30, 38].map((y) =>
        [14.5, 25].map((x) => (
          <g key={`f${x}-${y}`}>
            <rect x={x} y={y} width="7" height="5" rx="1" fill={LIGHT} />
            <rect x={x} y={y + 3.4} width="7" height="1.6" rx="0.5" fill={ACCENT} />
          </g>
        )),
      )}
      <rect x="18.5" y="47" width="9" height="9" rx="1.2" fill={ACCENT} />
      <rect x="4" y="55" width="56" height="3" rx="1.5" fill={NAVY} />
    </>
  ),
  house: (
    <>
      {/* хана */}
      <path d="M12 30 L32 14 L52 30 V54 H12 Z" fill={CREAM} />
      {/* яндан */}
      <rect x="42" y="12" width="6" height="11" rx="1" fill={NAVY} />
      {/* дээвэр */}
      <path
        d="M6 32 L32 10 L58 32"
        fill="none"
        stroke={NAVY}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* хаалга */}
      <rect x="27" y="38" width="10" height="16" rx="1.5" fill={NAVY} />
      <circle cx="34.5" cy="46.5" r="1" fill={ACCENT} />
      {/* цонх */}
      <rect x="15.5" y="36" width="8" height="8" rx="1.2" fill={NAVY} />
      <rect x="40.5" y="36" width="8" height="8" rx="1.2" fill={NAVY} />
      <path d="M19.5 36v8M15.5 40h8M44.5 36v8M40.5 40h8" stroke={LIGHT} strokeWidth="1.3" />
      {/* дээврийн цонх */}
      <circle cx="32" cy="25" r="3.2" fill={ACCENT} />
      {/* газар, бут */}
      <rect x="4" y="53" width="56" height="3" rx="1.5" fill={NAVY} />
      <circle cx="9" cy="51" r="4" fill={GREEN} />
      <circle cx="55" cy="51" r="4" fill={GREEN} />
    </>
  ),
  commercial: (
    <>
      {/* барилга */}
      <rect x="9" y="14" width="46" height="41" rx="2" fill={SOFT} />
      <rect x="9" y="14" width="46" height="41" rx="2" fill="none" stroke={NAVY} strokeWidth="2" />
      <rect x="7" y="9" width="50" height="7" rx="2" fill={NAVY} />
      {/* саравч (судалтай) */}
      <path d="M7 16 H57 L54 27 H10 Z" fill={LIGHT} />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M${7 + i * 10} 16 H${17 + i * 10} L${16.4 + i * 8.8} 27 H${10 + i * 8.8} Z`}
          fill={i % 2 === 0 ? ACCENT : LIGHT}
        />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={`s${i}`} cx={14.4 + i * 8.8} cy="27.5" r="4.4" fill={i % 2 === 0 ? ACCENT : LIGHT} />
      ))}
      <path d="M7 16 H57 L54 27 H10 Z" fill="none" stroke={NAVY} strokeWidth="2" strokeLinejoin="round" />
      {/* дэлгүүрийн цонх, хаалга */}
      <rect x="13" y="35" width="20" height="14" rx="1.5" fill={NAVY} />
      <path d="M16 46 L22 38" stroke={LIGHT} strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
      <rect x="37" y="35" width="13" height="20" rx="1.5" fill={NAVY} />
      <circle cx="47" cy="45.5" r="1" fill={ACCENT} />
      <rect x="4" y="54" width="56" height="3" rx="1.5" fill={NAVY} />
    </>
  ),
  object: (
    <>
      {/* үйлдвэр / агуулахын sawtooth дээвэр */}
      <path d="M8 30 L20 22 V30 L32 22 V30 L44 22 V30 H56 V55 H8 Z" fill={SOFT} />
      <path
        d="M8 55 V30 L20 22 V30 L32 22 V30 L44 22 V30 H56 V55"
        fill="none"
        stroke={NAVY}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* яндан + утаа */}
      <rect x="47" y="12" width="6" height="18" rx="1" fill={NAVY} />
      <circle cx="51" cy="8" r="2.6" fill={CREAM} />
      <circle cx="56" cy="6" r="1.8" fill={CREAM} />
      {/* дээд цонхнууд */}
      <rect x="12" y="34" width="8" height="5" rx="1" fill={NAVY} />
      <rect x="24" y="34" width="8" height="5" rx="1" fill={NAVY} />
      {/* том хаалга (хуйлмал) */}
      <rect x="36" y="36" width="16" height="19" rx="1.5" fill={NAVY} />
      {[40, 44, 48].map((y) => (
        <rect key={y} x="38" y={y} width="12" height="1.4" rx="0.7" fill={LIGHT} opacity="0.55" />
      ))}
      {/* жижиг хаалга */}
      <rect x="15" y="44" width="10" height="11" rx="1.2" fill={ACCENT} />
      <rect x="4" y="54" width="56" height="3" rx="1.5" fill={NAVY} />
    </>
  ),
  office: (
    <>
      {/* шилэн цамхаг */}
      <path d="M16 56 V12 L38 6 V56 Z" fill={NAVY} />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${19.5 + i * 4.6} ${55} V${12 - i * 1.2 + 0.5}`}
          stroke={LIGHT}
          strokeWidth="1.6"
          opacity="0.35"
        />
      ))}
      {[18, 26, 34, 42].map((y) => (
        <path key={`h${y}`} d={`M16 ${y} L38 ${y - 3}`} stroke={LIGHT} strokeWidth="1.2" opacity="0.5" />
      ))}
      <path d="M20 22 L28 14" stroke={LIGHT} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      {/* хажуугийн байр */}
      <rect x="38" y="22" width="16" height="34" rx="1.5" fill={SOFT} />
      <rect x="38" y="22" width="16" height="34" rx="1.5" fill="none" stroke={NAVY} strokeWidth="2" />
      {[28, 35, 42].map((y) => (
        <rect key={`w${y}`} x="42" y={y} width="8" height="3.4" rx="0.8" fill={NAVY} />
      ))}
      {/* цүнх (badge) */}
      <rect x="40" y="44" width="18" height="13" rx="2.5" fill={ACCENT} />
      <path
        d="M45 44 V41.5 a1.5 1.5 0 0 1 1.5 -1.5 h5 a1.5 1.5 0 0 1 1.5 1.5 V44"
        fill="none"
        stroke={NAVY}
        strokeWidth="1.8"
      />
      <rect x="40" y="49" width="18" height="1.6" fill={NAVY} opacity="0.85" />
      <rect x="47.5" y="47.8" width="3" height="4" rx="0.8" fill={NAVY} />
      <rect x="4" y="55" width="56" height="3" rx="1.5" fill={NAVY} />
    </>
  ),
};

export function hasCategoryIcon(value: string | undefined): boolean {
  return Boolean(value && ICONS[value]);
}

interface CategoryIconProps extends SVGProps<SVGSVGElement> {
  value: string;
}

export function CategoryIcon({ value, ...props }: CategoryIconProps) {
  const body = ICONS[value];
  if (!body) return null;
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" {...props}>
      {body}
    </svg>
  );
}
