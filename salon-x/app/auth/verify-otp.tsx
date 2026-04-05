import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/hooks';
import { colors, highlightColors } from '../../src/theme';
import { maskUsPhoneE164 } from '../../src/utils/phoneUsa';
import { hp, ms, vs, wp, RFValue } from '../../src/utils/responsive';

function formatCountdown(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function VerifyOtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ maskedPhone?: string; mode?: string }>();
  const { isAuthed, pendingPhoneE164, pendingMode, verifyOtp, resendOtp, resendCooldownUntilMs } = useAuth();

  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [maskedPhone, setMaskedPhone] = useState<string | null>(params.maskedPhone ?? null);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (isAuthed) {
      router.replace('/(tabs)');
    }
  }, [isAuthed, router]);

  useEffect(() => {
    // If user refreshed / lost pending OTP state, go back to login.
    const hasPhone = Boolean(pendingPhoneE164) || Boolean(params.maskedPhone);
    if (!hasPhone) router.replace('/auth/login');
  }, [pendingPhoneE164, params.maskedPhone, router]);

  useEffect(() => {
    if (params.maskedPhone) setMaskedPhone(params.maskedPhone);
  }, [params.maskedPhone]);

  const resendRemainingSec = useMemo(() => {
    if (!resendCooldownUntilMs) return 0;
    const remainingMs = resendCooldownUntilMs - now;
    return Math.max(0, Math.ceil(remainingMs / 1000));
  }, [resendCooldownUntilMs, now]);

  const modeLabel = useMemo(() => {
    const m = pendingMode ?? params.mode;
    return m === 'signup' ? 'Create account' : 'Log in';
  }, [pendingMode, params.mode]);

  const handleResend = async () => {
    if (resending) return;
    if (resendRemainingSec > 0) return;
    setErrorMsg(null);
    try {
      setResending(true);
      const res = await resendOtp();
      setMaskedPhone(res.maskedPhone);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Could not resend OTP.');
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async () => {
    if (verifying) return;
    setErrorMsg(null);
    try {
      const clean = code.replace(/\D/g, '');
      if (clean.length < 4) {
        setErrorMsg('Enter the OTP code.');
        return;
      }
      setVerifying(true);
      await verifyOtp({ code });
      router.replace('/(tabs)');
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'OTP verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const displayedMaskedPhone = maskedPhone ?? (pendingPhoneE164 ? maskUsPhoneE164(pendingPhoneE164) : '');

  const canVerify = code.replace(/\D/g, '').length >= 6 && !verifying;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <LinearGradient colors={['#010010', '#000000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brand}>{modeLabel}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Verify OTP</Text>
          <Text style={styles.subtitle}>We sent a code to {displayedMaskedPhone || 'your phone'}.</Text>

          <View style={styles.inputWrap}>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="Enter 6-digit OTP"
              placeholderTextColor="#8C8C8C"
              keyboardType="number-pad"
              style={styles.input}
              maxLength={6}
            />
          </View>

          {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleVerify}
            disabled={!canVerify}
            style={[styles.primaryBtn, !canVerify && styles.primaryBtnDisabled]}
          >
            {verifying ? <ActivityIndicator color="#000" /> : <Text style={styles.primaryBtnText}>VERIFY</Text>}
          </TouchableOpacity>

          <View style={styles.resendRow}>
            <Text style={styles.resendLabel}>Didn&apos;t get it?</Text>
            <Pressable onPress={handleResend} disabled={resendRemainingSec > 0 || resending}>
              <Text style={[styles.resendBtn, (resendRemainingSec > 0 || resending) && styles.resendBtnDisabled]}>
                {resendRemainingSec > 0 ? `Resend in ${formatCountdown(resendRemainingSec)}` : resending ? 'Resending...' : 'Resend OTP'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.editRow}>
            <Pressable onPress={() => router.push('/auth/login')}>
              <Text style={styles.link}>Edit phone number</Text>
            </Pressable>
          </View>

          <View style={styles.hintBox}>
            <Text style={styles.hintText}>
              Demo: use <Text style={{ color: colors.brand }}>123456</Text>.
            </Text>
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1, paddingHorizontal: wp(6) },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: hp(3), marginBottom: hp(2) },
  brand: { color: '#fff', fontFamily: 'Lato_700Bold', fontSize: RFValue(18) },
  headerSpacer: { width: 40 },
  card: {
    marginTop: hp(1),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: ms(16),
    gap: hp(1),
  },
  title: { color: '#fff', fontFamily: 'Lato_700Bold', fontSize: RFValue(20), marginTop: hp(1) },
  subtitle: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Lato_400Regular', fontSize: RFValue(13), lineHeight: RFValue(18) },
  inputWrap: { marginTop: hp(1) },
  input: {
    height: vs(48),
    backgroundColor: '#0f1012',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: wp(4),
    color: '#fff',
    fontFamily: 'Lato_400Regular',
    fontSize: RFValue(15),
  },
  error: { color: highlightColors.neonOrange, marginTop: hp(1), fontFamily: 'Lato_400Regular' },
  primaryBtn: {
    marginTop: hp(1),
    height: vs(52),
    borderRadius: ms(14),
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#0677B9',
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#000', fontFamily: 'Lato_700Bold', fontSize: RFValue(13), letterSpacing: 0.6, textTransform: 'uppercase' },
  resendRow: { marginTop: hp(2), flexDirection: 'row', alignItems: 'center', gap: wp(2), justifyContent: 'center' },
  resendLabel: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Lato_400Regular', fontSize: RFValue(13) },
  resendBtn: { color: highlightColors.neonPink, fontFamily: 'Lato_700Bold', fontSize: RFValue(13), textDecorationLine: 'underline' },
  resendBtnDisabled: { color: 'rgba(255,255,255,0.35)', textDecorationLine: 'none' },
  editRow: { marginTop: hp(1), alignItems: 'center' },
  link: { color: highlightColors.neonPink, fontFamily: 'Lato_700Bold', fontSize: RFValue(13), textDecorationLine: 'underline' },
  hintBox: { marginTop: hp(2), paddingVertical: hp(1.2), paddingHorizontal: wp(3), backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: ms(12) },
  hintText: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Lato_400Regular', fontSize: RFValue(12), lineHeight: RFValue(18) },
});

