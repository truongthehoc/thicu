export function CardPattern({ pattern, accent }) {
  switch (pattern) {
    case 'dots':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g fill={accent}>
            <circle cx="155" cy="18" r="2.6" opacity="0.22" />
            <circle cx="173" cy="18" r="2.6" opacity="0.18" />
            <circle cx="191" cy="18" r="2.6" opacity="0.14" />
            <circle cx="209" cy="18" r="2.6" opacity="0.1" />
            <circle cx="155" cy="36" r="2.6" opacity="0.16" />
            <circle cx="173" cy="36" r="2.6" opacity="0.24" />
            <circle cx="191" cy="36" r="2.6" opacity="0.18" />
            <circle cx="209" cy="36" r="2.6" opacity="0.12" />
            <circle cx="173" cy="54" r="2.6" opacity="0.14" />
            <circle cx="191" cy="54" r="2.6" opacity="0.2" />
            <circle cx="209" cy="54" r="2.6" opacity="0.15" />
            <circle cx="22" cy="118" r="34" opacity="0.06" />
            <circle cx="196" cy="112" r="46" opacity="0.07" />
          </g>
        </svg>
      );

    case 'hex':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g stroke={accent} strokeWidth="1.5" opacity="0.16">
            <polygon points="168,8 186,18 186,38 168,48 150,38 150,18" />
            <polygon points="204,8 222,18 222,38 204,48 186,38 186,18" />
            <polygon points="186,38 204,48 204,68 186,78 168,68 168,48" />
            <polygon points="150,38 168,48 168,68 150,78 132,68 132,48" opacity="0.55" />
            <polygon points="20,104 38,114 38,134 20,144 2,134 2,114" opacity="0.5" />
          </g>
        </svg>
      );

    case 'cross':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g stroke={accent} strokeWidth="2.4" strokeLinecap="round" opacity="0.16">
            <path d="M174 16v14M167 23h14" />
            <path d="M202 34v18M193 43h18" opacity="0.85" />
            <path d="M150 48v10M145 53h10" opacity="0.65" />
            <path d="M26 112v14M19 119h14" opacity="0.55" />
          </g>
          <circle cx="198" cy="22" r="36" fill={accent} opacity="0.06" />
        </svg>
      );

    case 'waves':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g stroke={accent} strokeWidth="1.7" opacity="0.17">
            <path d="M110 18 C135 4, 160 32, 185 18 C200 10, 212 16, 224 22" />
            <path d="M110 34 C135 20, 160 48, 185 34 C200 26, 212 32, 224 38" />
            <path d="M126 50 C148 38, 170 62, 194 50 C206 44, 216 48, 224 52" opacity="0.7" />
            <path d="M-8 124 C22 108, 52 138, 86 122" opacity="0.55" />
          </g>
        </svg>
      );

    case 'rings':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g stroke={accent} strokeWidth="1.5" opacity="0.16">
            <circle cx="194" cy="24" r="16" />
            <circle cx="194" cy="24" r="30" />
            <circle cx="194" cy="24" r="46" opacity="0.75" />
            <circle cx="194" cy="24" r="62" opacity="0.45" />
            <circle cx="16" cy="126" r="24" opacity="0.55" />
            <circle cx="16" cy="126" r="38" opacity="0.35" />
          </g>
        </svg>
      );

    case 'arcs':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path d="M156 0 A64 64 0 0 0 220 64 L220 0 Z" fill={accent} opacity="0.08" />
          <path d="M178 0 A42 42 0 0 0 220 42" stroke={accent} strokeWidth="2" opacity="0.2" />
          <path d="M140 0 A80 80 0 0 0 220 80" stroke={accent} strokeWidth="1.4" strokeDasharray="5 5" opacity="0.18" />
          <path d="M0 96 A44 44 0 0 1 44 140" stroke={accent} strokeWidth="1.8" opacity="0.14" />
        </svg>
      );

    case 'grid':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g stroke={accent} strokeWidth="1.1" opacity="0.14">
            <path d="M144 0v72M164 0v72M184 0v72M204 0v72" />
            <path d="M132 16h88M132 36h88M132 56h88" />
          </g>
          <rect x="164" y="16" width="20" height="20" fill={accent} opacity="0.09" />
          <rect x="184" y="36" width="20" height="20" fill={accent} opacity="0.07" />
        </svg>
      );

    case 'diamonds':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g stroke={accent} strokeWidth="1.5" opacity="0.17">
            <polygon points="178,10 192,24 178,38 164,24" />
            <polygon points="204,26 218,40 204,54 190,40" />
            <polygon points="152,26 166,40 152,54 138,40" opacity="0.6" />
            <polygon points="178,44 192,58 178,72 164,58" opacity="0.7" />
            <polygon points="24,108 36,120 24,132 12,120" opacity="0.55" />
          </g>
        </svg>
      );

    case 'stripes':
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" opacity="0.14">
            <line x1="146" y1="6" x2="178" y2="38" />
            <line x1="164" y1="4" x2="206" y2="46" />
            <line x1="184" y1="4" x2="220" y2="40" />
            <line x1="154" y1="34" x2="196" y2="76" opacity="0.7" />
            <line x1="6" y1="108" x2="34" y2="136" opacity="0.55" />
            <line x1="20" y1="108" x2="48" y2="136" opacity="0.4" />
          </g>
        </svg>
      );

    case 'chevrons':
    default:
      return (
        <svg className="exam-card-pattern" viewBox="0 0 220 140" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <g stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.16">
            <polyline points="150,24 162,12 174,24 186,12 198,24 210,12" />
            <polyline points="150,42 162,30 174,42 186,30 198,42 210,30" />
            <polyline points="162,60 174,48 186,60 198,48 210,60" opacity="0.7" />
            <polyline points="10,126 22,114 34,126 46,114" opacity="0.5" />
          </g>
        </svg>
      );
  }
}
