import React, { useMemo } from 'react';
import { Phone } from 'lucide-react';

export const COUNTRY_CODES = [
  { code: '+44', label: 'UK (+44)' }
];

function splitPhoneValue(value) {
  const raw = String(value || '').trim();
  if (!raw) return { code: '+44', number: '' };

  const sortedCodes = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  for (const item of sortedCodes) {
    if (raw.startsWith(item.code)) {
      return {
        code: item.code,
        number: raw.slice(item.code.length).trim()
      };
    }
  }
  return { code: '+44', number: raw };
}

export function isValidPhoneNumber(value) {
  const raw = String(value || '').trim();
  if (!raw) return false;
  const digits = raw.replace(/\D/g, '');
  if (raw.startsWith('+44')) {
    const localDigits = digits.slice(2).replace(/^0+/, '');
    return localDigits.length >= 10 && localDigits.length <= 11;
  }
  return digits.length >= 10 && digits.length <= 15;
}

export default function PhoneInput({
  value,
  onChange,
  required = false,
  placeholder = 'e.g. 7700 900123',
  inputClassName = 'py-2.5 text-sm bg-white',
  selectClassName = 'py-2.5 text-xs bg-sasta-yellow-cream/40'
}) {
  const { code, number } = useMemo(() => splitPhoneValue(value), [value]);

  const handleCodeChange = (nextCode) => {
    onChange(number ? `${nextCode} ${number}` : nextCode);
  };

  const handleNumberChange = (nextNumber) => {
    const cleaned = nextNumber.replace(/[^\d\s-]/g, '');
    onChange(cleaned ? `${code} ${cleaned}` : '');
  };

  return (
    <div className="flex items-stretch rounded-lg border border-sasta-border overflow-hidden focus-within:border-sasta-gold transition-colors bg-white">
      <select
        aria-label="Country code"
        value={code}
        onChange={(e) => handleCodeChange(e.target.value)}
        className={`shrink-0 border-r border-sasta-border px-2.5 font-semibold text-sasta-heading focus:outline-none ${selectClassName}`}
      >
        {COUNTRY_CODES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
      <div className="relative flex-1">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sasta-muted">
          <Phone className="h-3.5 w-3.5" />
        </div>
        <input
          type="tel"
          inputMode="tel"
          required={required}
          value={number}
          onChange={(e) => handleNumberChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full pl-9 pr-3 text-sasta-heading focus:outline-none ${inputClassName}`}
        />
      </div>
    </div>
  );
}
