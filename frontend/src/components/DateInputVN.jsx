import { useEffect, useRef, useState } from 'react';
import { formatDateVN } from '../utils/date';

function parseDisplayToISO(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';

  // dd/MM/yyyy or dd-MM-yyyy
  let m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) {
    const dd = Number(m[1]);
    const mm = Number(m[2]);
    const yy = Number(m[3]);
    if (yy >= 2000 && yy <= 2100 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${String(yy)}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    return null;
  }

  // Also tolerate YYYY-MM-DD paste
  m = s.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (m) {
    const yy = Number(m[1]);
    const mm = Number(m[2]);
    const dd = Number(m[3]);
    if (yy >= 2000 && yy <= 2100 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${String(yy)}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    return null;
  }

  return null;
}

/**
 * Displays and accepts dates strictly in dd/MM/yyyy format across all OS/browser locales,
 * while retaining the native visual calendar picker button.
 * External `value` / `onChange` stay ISO `YYYY-MM-DD` (or `''`).
 */
export function DateInputVN({
  id,
  value = '',
  onChange,
  min,
  max,
  required = false,
  placeholder = 'dd/MM/yyyy',
  className = 'form-control',
  style,
  ariaLabel,
  allowClear = false,
}) {
  const nativeRef = useRef(null);
  const [text, setText] = useState(() => (value ? formatDateVN(value) : ''));

  useEffect(() => {
    setText(value ? formatDateVN(value) : '');
  }, [value]);

  const openNativePicker = () => {
    const el = nativeRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback to focus/click below
      }
    }
    el.focus();
    el.click();
  };

  const handleTextChange = (e) => {
    const next = e.target.value;
    setText(next);
    if (!next.trim()) {
      if (!required) onChange('');
      return;
    }
    const iso = parseDisplayToISO(next);
    if (iso) {
      if (min && iso < min) return;
      if (max && iso > max) return;
      onChange(iso);
    }
  };

  const handleBlur = () => {
    if (!text.trim()) {
      if (required && value) {
        setText(formatDateVN(value));
      } else {
        onChange('');
      }
      return;
    }
    const iso = parseDisplayToISO(text);
    if (iso) {
      if (min && iso < min) {
        onChange(min);
        setText(formatDateVN(min));
        return;
      }
      if (max && iso > max) {
        onChange(max);
        setText(formatDateVN(max));
        return;
      }
      onChange(iso);
      setText(formatDateVN(iso));
    } else {
      // Revert invalid typing to last valid value
      setText(value ? formatDateVN(value) : '');
    }
  };

  return (
    <div className="date-input-vn" style={style}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        className={`${className} date-input-vn-text`}
        value={text}
        onChange={handleTextChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        required={required}
        aria-label={ariaLabel}
        autoComplete="off"
      />
      {allowClear && value && (
        <button
          type="button"
          className="date-input-vn-clear"
          onClick={() => {
            onChange('');
            setText('');
          }}
          aria-label="Xóa ngày"
          title="Xóa ngày"
        >
          ×
        </button>
      )}
      <button
        type="button"
        className="date-input-vn-btn"
        onClick={openNativePicker}
        aria-label="Mở lịch chọn ngày"
        title="Chọn ngày"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>
      <input
        ref={nativeRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        className="date-input-vn-native"
        value={value || ''}
        min={min}
        max={max}
        onChange={(e) => {
          const nextIso = e.target.value;
          onChange(nextIso);
          setText(nextIso ? formatDateVN(nextIso) : '');
        }}
      />
    </div>
  );
}
