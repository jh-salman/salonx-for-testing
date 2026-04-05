export function normalizeUsPhoneToE164(input: string): { e164: string; digits10: string; display: string } | null {
  const digits = (input ?? '').replace(/\D/g, '');

  // Accept:
  // - 10 digits (US local): 2086269799
  // - 11 digits starting with 1: 12086269799
  if (digits.length === 10) {
    const digits10 = digits;
    return { e164: `+1${digits10}`, digits10, display: formatUsPhone(digits10) };
  }

  if (digits.length === 11 && digits.startsWith('1')) {
    const digits10 = digits.slice(1);
    return { e164: `+${digits}`, digits10, display: formatUsPhone(digits10) };
  }

  return null;
}

export function maskUsPhoneE164(e164: string): string {
  // Expects "+1XXXXXXXXXX"
  const digits = (e164 ?? '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) {
    const digits10 = digits.slice(1);
    const area = digits10.slice(0, 3);
    const last2 = digits10.slice(8, 10);
    return `(${area}) ***-**${last2}`;
  }

  // Fallback: show last 2 digits
  const justDigits = digits.slice(-2);
  return `***-**${justDigits || '00'}`;
}

function formatUsPhone(digits10: string) {
  const a = digits10.slice(0, 3);
  const b = digits10.slice(3, 6);
  const c = digits10.slice(6, 10);
  return `(${a}) ${b}-${c}`;
}

