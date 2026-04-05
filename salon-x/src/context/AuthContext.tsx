import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { sessionKV } from '../utils/sessionKV';
import { normalizeUsPhoneToE164 } from '../utils/phoneUsa';

export type AuthMode = 'login' | 'signup';

type AuthContextType = {
  /** True after the persisted auth flag has been read from storage (first frame may be stale). */
  authHydrated: boolean;
  isAuthed: boolean;
  requestOtp: (args: { phoneInput: string; mode: AuthMode }) => Promise<{ maskedPhone: string }>;
  verifyOtp: (args: { code: string }) => Promise<void>;
  resendOtp: () => Promise<{ maskedPhone: string }>;
  pendingPhoneE164: string | null;
  pendingMode: AuthMode | null;
  otpExpected: string | null;
  otpExpiresAtMs: number | null;
  resendCooldownUntilMs: number | null;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_KEY = '@salonx/auth/v1';
const DEMO_OTP = '123456';
const RESEND_COOLDOWN_MS = 30_000;
const OTP_EXPIRES_MS = 5 * 60_000;

function getMaskedPhoneFromE164(phoneE164: string) {
  // Reuse mask helper through normalization input format:
  const digits = phoneE164.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) {
    const digits10 = digits.slice(1);
    const area = digits10.slice(0, 3);
    const last2 = digits10.slice(8, 10);
    return `(${area}) ***-**${last2}`;
  }
  // fallback:
  return phoneE164;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authHydrated, setAuthHydrated] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);

  const [pendingPhoneE164, setPendingPhoneE164] = useState<string | null>(null);
  const [pendingMode, setPendingMode] = useState<AuthMode | null>(null);
  const [otpExpected, setOtpExpected] = useState<string | null>(null);
  const [otpExpiresAtMs, setOtpExpiresAtMs] = useState<number | null>(null);
  const [resendCooldownUntilMs, setResendCooldownUntilMs] = useState<number | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const raw = await sessionKV.getItem(AUTH_KEY);
        setIsAuthed(raw === '1');
      } finally {
        setAuthHydrated(true);
      }
    })();
  }, []);

  const logout = useCallback(async () => {
    await sessionKV.setItem(AUTH_KEY, '0');
    setIsAuthed(false);
    setPendingPhoneE164(null);
    setPendingMode(null);
    setOtpExpected(null);
    setOtpExpiresAtMs(null);
    setResendCooldownUntilMs(null);
  }, []);

  const requestOtp = useCallback(
    async ({ phoneInput, mode }: { phoneInput: string; mode: AuthMode }) => {
      const normalized = normalizeUsPhoneToE164(phoneInput);
      if (!normalized) {
        throw new Error('Please enter a valid US phone number (10 digits or +1XXXXXXXXXX).');
      }

      // TODO (functionality -> api): replace with API call to send OTP.
      setPendingPhoneE164(normalized.e164);
      setPendingMode(mode);
      setOtpExpected(DEMO_OTP);
      setOtpExpiresAtMs(Date.now() + OTP_EXPIRES_MS);
      setResendCooldownUntilMs(Date.now() + RESEND_COOLDOWN_MS);

      return { maskedPhone: getMaskedPhoneFromE164(normalized.e164) };
    },
    []
  );

  const resendOtp = useCallback(async () => {
    if (!pendingPhoneE164 || !pendingMode) {
      throw new Error('No phone number to resend OTP.');
    }
    // TODO (functionality -> api): replace with API call to resend OTP.
    setOtpExpected(DEMO_OTP);
    setOtpExpiresAtMs(Date.now() + OTP_EXPIRES_MS);
    setResendCooldownUntilMs(Date.now() + RESEND_COOLDOWN_MS);
    return { maskedPhone: getMaskedPhoneFromE164(pendingPhoneE164) };
  }, [pendingMode, pendingPhoneE164]);

  const verifyOtp = useCallback(
    async ({ code }: { code: string }) => {
      const expected = otpExpected;
      if (!expected || !pendingPhoneE164) throw new Error('OTP flow expired. Please request OTP again.');

      const expires = otpExpiresAtMs;
      if (expires && Date.now() > expires) throw new Error('OTP expired. Please request OTP again.');

      const clean = code.replace(/\D/g, '').trim();
      if (clean.length < 4) throw new Error('Enter the OTP code.');

      if (clean !== expected) throw new Error('Invalid OTP code.');

      setIsAuthed(true);
      await sessionKV.setItem(AUTH_KEY, '1');

      // Clear OTP state after success.
      setPendingPhoneE164(null);
      setPendingMode(null);
      setOtpExpected(null);
      setOtpExpiresAtMs(null);
      setResendCooldownUntilMs(null);

      // Navigation happens inside screens; no hard redirect here.
    },
    [otpExpected, otpExpiresAtMs, pendingPhoneE164]
  );

  const value = useMemo<AuthContextType>(
    () => ({
      authHydrated,
      isAuthed,
      requestOtp,
      verifyOtp,
      resendOtp,
      pendingPhoneE164,
      pendingMode,
      otpExpected,
      otpExpiresAtMs,
      resendCooldownUntilMs,
      logout,
    }),
    [
      authHydrated,
      isAuthed,
      requestOtp,
      verifyOtp,
      resendOtp,
      pendingPhoneE164,
      pendingMode,
      otpExpected,
      otpExpiresAtMs,
      resendCooldownUntilMs,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

