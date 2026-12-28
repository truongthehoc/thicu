export const CARD_THEMES = [
  {
    id: 'sapphire',
    pattern: 'dots',
    accent: '#2563eb',
    accentHover: '#1d4ed8',
    tint: '#eff6ff',
    tintEnd: '#f8fbff',
    border: '#bfdbfe',
    badgeBg: '#dbeafe',
    badgeText: '#1e40af',
    shadow: 'rgba(37, 99, 235, 0.14)',
  },
  {
    id: 'emerald',
    pattern: 'hex',
    accent: '#059669',
    accentHover: '#047857',
    tint: '#ecfdf5',
    tintEnd: '#f5fdf9',
    border: '#a7f3d0',
    badgeBg: '#d1fae5',
    badgeText: '#065f46',
    shadow: 'rgba(5, 150, 105, 0.14)',
  },
  {
    id: 'rose',
    pattern: 'cross',
    accent: '#e11d48',
    accentHover: '#be123c',
    tint: '#fff1f2',
    tintEnd: '#fff8f8',
    border: '#fecdd3',
    badgeBg: '#ffe4e6',
    badgeText: '#9f1239',
    shadow: 'rgba(225, 29, 72, 0.14)',
  },
  {
    id: 'amber',
    pattern: 'waves',
    accent: '#d97706',
    accentHover: '#b45309',
    tint: '#fffbeb',
    tintEnd: '#fffdf4',
    border: '#fde68a',
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    shadow: 'rgba(217, 119, 6, 0.15)',
  },
  {
    id: 'cyan',
    pattern: 'rings',
    accent: '#0284c7',
    accentHover: '#0369a1',
    tint: '#f0f9ff',
    tintEnd: '#f7fcff',
    border: '#bae6fd',
    badgeBg: '#e0f2fe',
    badgeText: '#075985',
    shadow: 'rgba(2, 132, 199, 0.14)',
  },
  {
    id: 'orange',
    pattern: 'arcs',
    accent: '#ea580c',
    accentHover: '#c2410c',
    tint: '#fff7ed',
    tintEnd: '#fffbf6',
    border: '#fed7aa',
    badgeBg: '#ffedd5',
    badgeText: '#9a3412',
    shadow: 'rgba(234, 88, 12, 0.14)',
  },
  {
    id: 'violet',
    pattern: 'grid',
    accent: '#7c3aed',
    accentHover: '#6d28d9',
    tint: '#f5f3ff',
    tintEnd: '#faf9ff',
    border: '#ddd6fe',
    badgeBg: '#ede9fe',
    badgeText: '#5b21b6',
    shadow: 'rgba(124, 58, 237, 0.14)',
  },
  {
    id: 'teal',
    pattern: 'diamonds',
    accent: '#0d9488',
    accentHover: '#0f766e',
    tint: '#f0fdfa',
    tintEnd: '#f7fefd',
    border: '#99f6e4',
    badgeBg: '#ccfbf1',
    badgeText: '#115e59',
    shadow: 'rgba(13, 148, 136, 0.14)',
  },
  {
    id: 'fuchsia',
    pattern: 'stripes',
    accent: '#c026d3',
    accentHover: '#a21caf',
    tint: '#fdf4ff',
    tintEnd: '#fef9ff',
    border: '#f5d0fe',
    badgeBg: '#fae8ff',
    badgeText: '#86198f',
    shadow: 'rgba(192, 38, 211, 0.14)',
  },
  {
    id: 'indigo',
    pattern: 'chevrons',
    accent: '#4f46e5',
    accentHover: '#4338ca',
    tint: '#eef2ff',
    tintEnd: '#f6f8ff',
    border: '#c7d2fe',
    badgeBg: '#e0e7ff',
    badgeText: '#3730a3',
    shadow: 'rgba(79, 70, 229, 0.14)',
  },
];

// Semantic hints for common medical specialties so iconic specialties get intuitive colors
const KEYWORD_THEME_INDEX = [
  [/cấp cứu|cap cuu|cacu|tim mạch|tim mach|hồi sức|hoi suc/i, 2], // rose + cross
  [/da liễu|da lieu|dali/i, 3], // amber + waves
  [/cơ xương khớp|co xuong khop|ncxk|phục hồi/i, 1], // emerald + hex
  [/chấn thương|chan thuong|ctch|chỉnh hình|chinh hinh/i, 5], // orange + arcs
  [/chẩn đoán hình ảnh|chan doan hinh anh|cdha|x-quang|x quang|siêu âm/i, 4], // cyan + rings
  [/ngoại|ngoai|phẫu thuật|phau thuat/i, 6], // violet + grid
  [/nhi|trẻ em/i, 7], // teal + diamonds
  [/sản|phu khoa|phụ khoa/i, 8], // fuchsia + stripes
  [/nội|noi khoa/i, 0], // sapphire + dots
  [/thần kinh|than kinh|tâm thần|mắt|tai mũi họng|răng hàm mặt/i, 9], // indigo + chevrons
];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getBaseThemeIndex(exam) {
  const combined = `${exam.code || ''} ${exam.name || ''}`.trim();
  for (const [regex, idx] of KEYWORD_THEME_INDEX) {
    if (regex.test(combined)) return idx;
  }
  const seed = combined || String(exam.specialtyId || exam.id || '0');
  return hashString(seed) % CARD_THEMES.length;
}

/**
 * Assigns a stable, visually distinct theme per specialty card,
 * ensuring adjacent cards in the list do not repeat the same palette/pattern.
 */
export function assignCardThemes(exams) {
  const result = [];
  let prevIdx = -1;

  for (let i = 0; i < exams.length; i += 1) {
    let idx = getBaseThemeIndex(exams[i]);
    if (idx === prevIdx) {
      idx = (idx + 1) % CARD_THEMES.length;
    }
    prevIdx = idx;
    result.push(CARD_THEMES[idx]);
  }
  return result;
}
