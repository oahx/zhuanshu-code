import type { TemplateId } from "../../shared/types";

interface Props {
  templateId: TemplateId;
  className?: string;
}

/**
 * Bespoke luminous miniature artwork for each template card so the exhibition gallery
 * showcases rich atmospheric scenes instead of flat CSS gradient placeholders.
 */
export function TemplatePosterArt({ templateId, className = "" }: Props) {
  switch (templateId) {
    case "christmaseve":
      return (
        <svg
          viewBox="0 0 400 220"
          className={`h-full w-full ${className}`}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="ce-bg" cx="50%" cy="54%" r="65%">
              <stop offset="0%" stopColor="#2c1f12" />
              <stop offset="52%" stopColor="#0a1020" />
              <stop offset="100%" stopColor="#04060d" />
            </radialGradient>
            <radialGradient id="ce-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffe7a8" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#e8b85a" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#e8b85a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ce-ribbon" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#ffe8a8" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#fff8e6" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <rect width="400" height="220" fill="url(#ce-bg)" />
          <ellipse cx="200" cy="186" rx="110" ry="16" fill="url(#ce-glow)" opacity="0.45" />
          <circle cx="200" cy="115" r="78" fill="url(#ce-glow)" opacity="0.28" />

          {/* Tiered golden particle silhouette */}
          <g fill="#f5d796" opacity="0.88">
            <polygon points="200,34 176,78 224,78" fill="#e8c170" opacity="0.24" />
            <polygon points="200,56 160,114 240,114" fill="#d9a84f" opacity="0.22" />
            <polygon points="200,82 142,150 258,150" fill="#c9933c" opacity="0.2" />
            <polygon points="200,112 126,182 274,182" fill="#b47a2d" opacity="0.18" />
          </g>

          {/* Spiral liquid-gold ribbon */}
          <path
            d="M138 176 C175 162, 232 166, 250 148 C262 135, 162 138, 158 122 C154 106, 232 110, 234 94 C236 80, 174 84, 178 68 C182 54, 214 54, 200 38"
            fill="none"
            stroke="url(#ce-ribbon)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Glowing ornaments & particle shimmer */}
          {[
            [200, 34, 4.2, "#fff8e1"],
            [182, 72, 2.4, "#fbbf24"],
            [216, 76, 2.8, "#fb7185"],
            [170, 108, 3, "#fde68a"],
            [204, 102, 2.2, "#fff7e6"],
            [232, 114, 2.8, "#fbbf24"],
            [156, 146, 3.2, "#fb7185"],
            [192, 138, 2.5, "#fff7e6"],
            [228, 144, 3, "#fde68a"],
            [248, 172, 2.6, "#fbbf24"],
            [144, 174, 2.8, "#fde68a"],
            [204, 168, 3.1, "#fb7185"],
          ].map(([cx, cy, r, fill], idx) => (
            <g key={idx}>
              <circle cx={cx as number} cy={cy as number} r={(r as number) * 3.2} fill={fill as string} opacity="0.22" />
              <circle cx={cx as number} cy={cy as number} r={r as number} fill={fill as string} />
            </g>
          ))}

          {/* Topper Bethlehem Star */}
          <path
            d="M200 18 L203 30 L215 33 L203 36 L200 48 L197 36 L185 33 L197 30 Z"
            fill="#fff8dc"
          />
          <circle cx="200" cy="33" r="18" fill="url(#ce-glow)" opacity="0.7" />

          {/* Glowing Ruby-Gold Peace Apples (平安果) resting at tree base */}
          <g transform="translate(262, 168)">
            <circle cx="0" cy="4" r="18" fill="#e11d48" opacity="0.22" />
            <path
              d="M0 -6 C-6 -8, -11 -2, -10 5 C-9 11, -4 14, 0 12 C4 14, 9 11, 10 5 C11 -2, 6 -8, 0 -6 Z"
              fill="#e11d48"
              stroke="#fda4af"
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            <ellipse cx="-3.5" cy="1" rx="2" ry="3.5" fill="#fff1f2" opacity="0.38" transform="rotate(-18 -3.5 1)" />
            <path d="M0 -6 Q1 -12, 4 -13" fill="none" stroke="#f5d487" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M1 -9 Q6 -13, 9 -9 Q5 -6, 1 -9 Z" fill="#f5d487" />
          </g>
          <g transform="translate(132, 174) scale(0.78)">
            <circle cx="0" cy="4" r="16" fill="#e11d48" opacity="0.2" />
            <path
              d="M0 -6 C-6 -8, -11 -2, -10 5 C-9 11, -4 14, 0 12 C4 14, 9 11, 10 5 C11 -2, 6 -8, 0 -6 Z"
              fill="#be123c"
              stroke="#fda4af"
              strokeOpacity="0.4"
              strokeWidth="0.9"
            />
            <path d="M0 -6 Q-1 -12, -3 -13" fill="none" stroke="#f5d487" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M-1 -9 Q-6 -13, -9 -9 Q-5 -6, -1 -9 Z" fill="#f5d487" />
          </g>

          {/* Falling snow bokeh */}
          {[
            [44, 42, 1.8], [78, 88, 1.2], [110, 36, 2.2], [312, 48, 2],
            [352, 92, 1.5], [296, 128, 1.3], [66, 152, 2.3], [344, 162, 1.8],
            [128, 66, 1.1], [272, 62, 1.6], [88, 118, 1.4], [326, 28, 1.2],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#fff7e6" opacity="0.55" />
          ))}
        </svg>
      );

    case "snowglobe":
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <defs>
            <radialGradient id="sg-bg" cx="50%" cy="46%" r="65%">
              <stop offset="0%" stopColor="#162542" />
              <stop offset="55%" stopColor="#091021" />
              <stop offset="100%" stopColor="#04070f" />
            </radialGradient>
            <radialGradient id="sg-warm" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffd166" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="220" fill="url(#sg-bg)" />
          {/* Pedestal */}
          <path d="M144 166 L256 166 L266 196 L134 196 Z" fill="#2c1a16" stroke="#e8c987" strokeOpacity="0.55" strokeWidth="1.2" />
          <rect x="176" y="175" width="48" height="12" rx="3" fill="#e8c987" fillOpacity="0.7" />
          {/* Glass dome */}
          <circle cx="200" cy="108" r="68" fill="#0d1b36" fillOpacity="0.55" stroke="#bae6fd" strokeOpacity="0.48" strokeWidth="1.8" />
          <path d="M148 138 Q200 154, 252 138 A68 68 0 0 1 148 138 Z" fill="#e2effd" fillOpacity="0.88" />
          {/* Cozy glowing cabin */}
          <circle cx="188" cy="126" r="28" fill="url(#sg-warm)" />
          <rect x="170" y="114" width="36" height="24" rx="2" fill="#5c3624" />
          <polygon points="164,116 188,94 212,116" fill="#f8fafc" />
          <rect x="177" y="121" width="8" height="8" rx="1" fill="#ffd166" />
          <rect x="191" y="121" width="8" height="8" rx="1" fill="#ffd166" />
          {/* Mini tree & snowman */}
          <polygon points="228,104 216,138 240,138" fill="#15805a" />
          <circle cx="215" cy="134" r="6" fill="#f8fafc" />
          <circle cx="215" cy="125" r="4.2" fill="#f8fafc" />
          {/* Glass specular arc & snow */}
          <path d="M150 86 A56 56 0 0 1 182 52" fill="none" stroke="#ffffff" strokeOpacity="0.48" strokeWidth="3" strokeLinecap="round" />
          {[
            [168, 76, 1.8], [198, 66, 2.2], [226, 82, 1.5], [156, 108, 1.6], [242, 104, 2], [208, 92, 1.4],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#ffffff" opacity="0.8" />
          ))}
        </svg>
      );

    case "icetree":
      return (
        <svg
          viewBox="0 0 400 220"
          className={`h-full w-full ${className}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ice-bg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#020612" />
              <stop offset="60%" stopColor="#051329" />
              <stop offset="100%" stopColor="#0a2040" />
            </linearGradient>
            <linearGradient id="ice-aurora" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0" />
              <stop offset="30%" stopColor="#34d399" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="ice-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="220" fill="url(#ice-bg)" />

          {/* Polar aurora ribbon */}
          <path
            d="M0 78 Q95 22, 200 54 T400 38 L400 94 Q295 106, 200 84 T0 112 Z"
            fill="url(#ice-aurora)"
          />

          {/* Shimmering star ocean horizon */}
          <ellipse cx="200" cy="188" rx="176" ry="22" fill="url(#ice-glow)" opacity="0.32" />
          <path
            d="M16 184 Q110 174, 200 184 T384 180"
            fill="none"
            stroke="#7dd3fc"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="2 6"
          />

          {/* Ice crystal tree */}
          <circle cx="195" cy="116" r="76" fill="url(#ice-glow)" opacity="0.26" />
          <path
            d="M140 176 C175 162, 224 164, 244 148 C254 138, 162 140, 156 122 C152 108, 226 110, 228 94 C230 80, 174 82, 178 66 C182 54, 210 52, 195 38"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.9"
          />
          <polygon points="195,38 134,178 256,178" fill="#38bdf8" opacity="0.16" />

          {/* Heart crown topper */}
          <path
            d="M195 36 C195 31, 187 28, 187 34 C187 39, 195 43, 195 45 C195 43, 203 39, 203 34 C203 28, 195 31, 195 36 Z"
            fill="#f0f9ff"
          />
          <circle cx="195" cy="36" r="16" fill="url(#ice-glow)" opacity="0.65" />

          {/* Starlight snow dots */}
          {[
            [52, 54, 1.8], [96, 134, 1.4], [148, 86, 1.6], [268, 72, 2.2],
            [320, 118, 1.8], [354, 62, 1.4], [296, 168, 2], [82, 172, 1.6],
            [184, 96, 2.2], [216, 128, 2.4], [166, 154, 2], [228, 162, 1.8],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#e0f2fe" opacity="0.72" />
          ))}
        </svg>
      );

    case "cakeletter":
    case "cake3d":
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <defs>
            <radialGradient id="ck-bg" cx="50%" cy="62%" r="65%">
              <stop offset="0%" stopColor="#2a1d26" />
              <stop offset="55%" stopColor="#121520" />
              <stop offset="100%" stopColor="#070a12" />
            </radialGradient>
            <radialGradient id="ck-flame" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="40%" stopColor="#fbbf24" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="220" fill="url(#ck-bg)" />
          {/* Fireworks left & right */}
          {[
            [92, 66, "#fb7185"],
            [308, 58, "#fde047"],
          ].map(([fx, fy, col], idx) => (
            <g key={idx} stroke={col as string} strokeLinecap="round" opacity="0.78">
              {Array.from({ length: 12 }).map((_, k) => {
                const a = (k * Math.PI) / 6;
                return (
                  <line
                    key={k}
                    x1={(fx as number) + Math.cos(a) * 6}
                    y1={(fy as number) + Math.sin(a) * 6}
                    x2={(fx as number) + Math.cos(a) * 26}
                    y2={(fy as number) + Math.sin(a) * 26}
                    strokeWidth="1.6"
                  />
                );
              })}
            </g>
          ))}
          {/* Plate & Cake */}
          <ellipse cx="200" cy="176" rx="74" ry="15" fill="#e2e8f0" opacity="0.82" />
          <rect x="150" y="128" width="100" height="44" rx="14" fill="#3b2322" stroke="#e8c987" strokeOpacity="0.35" />
          <ellipse cx="200" cy="128" rx="50" ry="13" fill="#4f2f2b" />
          {/* Candle & plume */}
          <rect x="195" y="92" width="10" height="36" rx="3" fill="#7dd3fc" />
          <circle cx="200" cy="84" r="24" fill="url(#ck-flame)" />
          <ellipse cx="200" cy="85" rx="4.5" ry="8" fill="#fef08a" />
          <path
            d="M200 84 Q248 64, 294 52"
            fill="none"
            stroke="#fbbf24"
            strokeOpacity="0.5"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );

    case "heart3d":
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <defs>
            <radialGradient id="h3-bg" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#2b0f1e" />
              <stop offset="60%" stopColor="#0c0814" />
              <stop offset="100%" stopColor="#05060b" />
            </radialGradient>
            <radialGradient id="h3-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff8fab" stopOpacity="0.8" />
              <stop offset="60%" stopColor="#f43f5e" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="220" fill="url(#h3-bg)" />
          <circle cx="200" cy="102" r="76" fill="url(#h3-glow)" />
          <ellipse cx="200" cy="170" rx="108" ry="18" fill="none" stroke="#fda4af" strokeOpacity="0.45" strokeDasharray="3 6" />
          <path
            d="M200 144 C200 144, 140 108, 140 76 C140 56, 158 46, 174 48 C186 50, 195 58, 200 66 C205 58, 214 50, 226 48 C242 46, 260 56, 260 76 C260 108, 200 144, 200 144 Z"
            fill="none"
            stroke="#ff8fab"
            strokeWidth="2.5"
            strokeDasharray="2 5"
          />
          <path
            d="M200 132 C200 132, 154 102, 154 78 C154 64, 166 58, 178 59 C187 60, 195 66, 200 72 C205 66, 213 60, 222 59 C234 58, 246 64, 246 78 C246 102, 200 132, 200 132 Z"
            fill="#fb7185"
            fillOpacity="0.2"
          />
        </svg>
      );

    case "heartpopups":
    case "popups":
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <defs>
            <linearGradient id="hp-bg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#35192a" />
              <stop offset="50%" stopColor="#1f1526" />
              <stop offset="100%" stopColor="#261f18" />
            </linearGradient>
          </defs>
          <rect width="400" height="220" fill="url(#hp-bg)" />
          {[
            [110, 56, "#ffe4ef", -6],
            [236, 52, "#fef3c7", 5],
            [82, 114, "#e0f2fe", -4],
            [252, 112, "#ede9fe", 7],
            [144, 146, "#dcfce7", -3],
            [212, 142, "#ffedd5", 4],
          ].map(([x, y, fill, rot], i) => (
            <g key={i} transform={`translate(${x}, ${y}) rotate(${rot})`}>
              <rect width="74" height="40" rx="8" fill={fill as string} fillOpacity="0.88" />
              <circle cx="10" cy="10" r="2.2" fill="#fb7185" />
              <circle cx="18" cy="10" r="2.2" fill="#f59e0b" />
              <rect x="10" y="19" width="46" height="4" rx="2" fill="#6b2139" fillOpacity="0.35" />
              <rect x="10" y="27" width="32" height="4" rx="2" fill="#6b2139" fillOpacity="0.25" />
            </g>
          ))}
        </svg>
      );

    case "envelope":
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <defs>
            <radialGradient id="env-bg" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#2b1e16" />
              <stop offset="100%" stopColor="#090a10" />
            </radialGradient>
          </defs>
          <rect width="400" height="220" fill="url(#env-bg)" />
          <rect x="116" y="64" width="168" height="106" rx="10" fill="#171923" stroke="#e8c987" strokeOpacity="0.55" strokeWidth="1.5" />
          <path d="M118 68 L200 124 L282 68" fill="none" stroke="#e8c987" strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="200" cy="122" r="15" fill="#9f1239" stroke="#f3d99d" strokeWidth="1.5" />
          <circle cx="200" cy="122" r="7" fill="#fb7185" opacity="0.55" />
        </svg>
      );

    case "countdown":
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <defs>
            <linearGradient id="cd-bg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#070b1a" />
              <stop offset="100%" stopColor="#1b1422" />
            </linearGradient>
            <radialGradient id="cd-lan" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="220" fill="url(#cd-bg)" />
          {[
            [110, 128, 1],
            [200, 82, 1.25],
            [292, 122, 0.9],
            [154, 158, 0.72],
            [252, 152, 0.75],
          ].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x}, ${y}) scale(${s})`}>
              <circle cx="0" cy="0" r="24" fill="url(#cd-lan)" opacity="0.65" />
              <rect x="-10" y="-14" width="20" height="26" rx="7" fill="#fbbf24" fillOpacity="0.85" />
              <rect x="-6" y="-8" width="12" height="14" rx="4" fill="#fffbeb" fillOpacity="0.8" />
            </g>
          ))}
        </svg>
      );

    case "fireworks":
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <rect width="400" height="220" fill="#070a14" />
          {[
            [132, 86, 44, "#fb7185"],
            [262, 74, 52, "#f3d99d"],
            [204, 134, 34, "#7dd3fc"],
          ].map(([cx, cy, rad, col], idx) => (
            <g key={idx} stroke={col as string} strokeLinecap="round">
              {Array.from({ length: 16 }).map((_, k) => {
                const a = (k * Math.PI) / 8;
                return (
                  <line
                    key={k}
                    x1={(cx as number) + Math.cos(a) * 8}
                    y1={(cy as number) + Math.sin(a) * 8}
                    x2={(cx as number) + Math.cos(a) * (rad as number)}
                    y2={(cy as number) + Math.sin(a) * (rad as number)}
                    strokeWidth="1.8"
                    strokeOpacity="0.82"
                  />
                );
              })}
            </g>
          ))}
        </svg>
      );

    case "carousel":
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <rect width="400" height="220" fill="#0d0d16" />
          <g transform="translate(112, 48) rotate(-8)">
            <rect width="84" height="106" rx="6" fill="#f8fafc" fillOpacity="0.12" stroke="#e8c987" strokeOpacity="0.4" />
            <rect x="8" y="10" width="68" height="68" rx="4" fill="#fb7185" fillOpacity="0.28" />
          </g>
          <g transform="translate(158, 38) rotate(2)">
            <rect width="92" height="118" rx="6" fill="#f8fafc" fillOpacity="0.18" stroke="#f3d99d" strokeOpacity="0.7" />
            <rect x="9" y="10" width="74" height="76" rx="4" fill="#e8c987" fillOpacity="0.32" />
          </g>
          <g transform="translate(222, 54) rotate(10)">
            <rect width="82" height="104" rx="6" fill="#f8fafc" fillOpacity="0.1" stroke="#e8c987" strokeOpacity="0.35" />
            <rect x="8" y="10" width="66" height="66" rx="4" fill="#7dd3fc" fillOpacity="0.25" />
          </g>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} aria-hidden="true">
          <defs>
            <radialGradient id={`def-${templateId}`} cx="50%" cy="50%" r="62%">
              <stop offset="0%" stopColor="#1e1a29" />
              <stop offset="100%" stopColor="#070910" />
            </radialGradient>
          </defs>
          <rect width="400" height="220" fill={`url(#def-${templateId})`} />
          <circle cx="200" cy="110" r="52" fill="#e8c987" fillOpacity="0.12" />
          <circle cx="200" cy="110" r="28" fill="none" stroke="#e8c987" strokeOpacity="0.42" strokeDasharray="3 5" />
          <path
            d="M200 84 L204 104 L224 108 L204 112 L200 132 L196 112 L176 108 L196 104 Z"
            fill="#f3d99d"
            opacity="0.88"
          />
          {[
            [92, 62, 1.8], [308, 72, 2.1], [122, 158, 1.5], [286, 154, 1.8],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#fff7e6" opacity="0.55" />
          ))}
        </svg>
      );
  }
}
