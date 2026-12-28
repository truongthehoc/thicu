const SHIFT_PALETTES = [
  // 0: Ca 1 / Sáng — Sapphire Blue
  { bg: '#eff6ff', text: '#1d4ed8', border: '#93c5fd', dot: '#2563eb' },
  // 1: Ca 2 — Emerald Green
  { bg: '#ecfdf5', text: '#047857', border: '#6ee7b7', dot: '#10b981' },
  // 2: Ca 3 — Violet Purple
  { bg: '#f5f3ff', text: '#6d28d9', border: '#c4b5fd', dot: '#7c3aed' },
  // 3: Ca 4 — Warm Amber / Orange
  { bg: '#fff7ed', text: '#c2410c', border: '#fdba74', dot: '#ea580c' },
  // 4: Ca 5 — Rose Crimson
  { bg: '#fff1f2', text: '#be123c', border: '#fda4af', dot: '#e11d48' },
  // 5: Ca 6 — Cyan Sky
  { bg: '#ecfeff', text: '#0e7490', border: '#67e8f9', dot: '#06b6d4' },
  // 6: Ca 7 — Fuchsia Plum
  { bg: '#fdf4ff', text: '#a21caf', border: '#f0abfc', dot: '#c026d3' },
  // 7: Ca 8 — Indigo Deep
  { bg: '#eef2ff', text: '#3730a3', border: '#a5b4fc', dot: '#4f46e5' },
];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Returns a consistent, high-contrast color theme for each exam shift.
 * Matches explicit shift numbers ("Ca 1", "Ca 2", "Ca 3"...) so adjacent shifts
 * always get unmistakably distinct colors.
 */
export function getShiftTheme(shiftLabel) {
  const raw = String(shiftLabel || '').trim();
  if (!raw) return SHIFT_PALETTES[0];

  // Match "Ca 1", "Ca 2", "Ca 3", "Shift 1", "Đợt 2", etc.
  const numMatch = raw.match(/(?:ca|shift|đợt|dot|nhóm|nhom)\s*0*(\d+)/i);
  if (numMatch) {
    const num = Math.max(1, Number(numMatch[1]));
    return SHIFT_PALETTES[(num - 1) % SHIFT_PALETTES.length];
  }

  // Fallback keywords
  if (/sáng|sang|morning/i.test(raw)) return SHIFT_PALETTES[0];
  if (/trưa|trua|noon/i.test(raw)) return SHIFT_PALETTES[3];
  if (/chiều|chieu|afternoon/i.test(raw)) return SHIFT_PALETTES[1];
  if (/tối|toi|evening|night/i.test(raw)) return SHIFT_PALETTES[2];

  return SHIFT_PALETTES[hashString(raw.toLowerCase()) % SHIFT_PALETTES.length];
}

export function getShiftBadgeStyle(shiftLabel) {
  const p = getShiftTheme(shiftLabel);
  return {
    backgroundColor: p.bg,
    color: p.text,
    borderColor: p.border,
  };
}
