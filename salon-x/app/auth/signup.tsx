import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../src/hooks';
import { highlightColors, colors } from '../../src/theme';
import { normalizeUsPhoneToE164 } from '../../src/utils/phoneUsa';
import { hp, ms, vs, wp, RFValue } from '../../src/utils/responsive';

export default function SignupScreen() {
  const router = useRouter();
  const { requestOtp } = useAuth();

  const [phoneInput, setPhoneInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalized = useMemo(() => normalizeUsPhoneToE164(phoneInput), [phoneInput]);
  const canSend = Boolean(normalized) && !sending;

  const handleSendOtp = async () => {
    if (sending) return;
    setErrorMsg(null);
    try {
      if (!normalized) {
        setErrorMsg('Please enter a valid US phone number (10 digits or +1XXXXXXXXXX).');
        return;
      }
      setSending(true);
      const res = await requestOtp({ phoneInput, mode: 'signup' });
      router.push({
        pathname: '/auth/verify-otp',
        params: { maskedPhone: res.maskedPhone, mode: 'signup' },
      });
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Could not send OTP.');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <LinearGradient colors={['#010010', '#000000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brand}>SalonX</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Enter your phone and confirm via OTP.</Text>

          <View style={styles.inputWrap}>
            <TextInput
              value={phoneInput}
              onChangeText={setPhoneInput}
              placeholder="Phone number (US)"
              placeholderTextColor="#8C8C8C"
              keyboardType="phone-pad"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </View>

          {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSendOtp}
            disabled={!canSend}
            style={[styles.primaryBtn, !canSend && styles.primaryBtnDisabled]}
          >
            {sending ? <ActivityIndicator color="#000" /> : <Text style={styles.primaryBtnText}>SEND OTP</Text>}
          </TouchableOpacity>

          <View style={styles.bottomRow}>
            <Text style={styles.bottomText}>Already have an account?</Text>
            <Pressable onPress={() => router.push('/auth/login')}>
              <Text style={styles.link}>Log in</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.devHintWrap}>
          <Text style={styles.devHint}>
            Demo: OTP code is <Text style={{ color: colors.brand }}>{'123456'}</Text>.
          </Text>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1, paddingHorizontal: wp(6) },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: hp(3), marginBottom: hp(2) },
  brand: { color: '#fff', fontFamily: 'Lato_700Bold', fontSize: RFValue(22) },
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
  bottomRow: { marginTop: hp(2), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wp(2) },
  bottomText: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Lato_400Regular', fontSize: RFValue(13) },
  link: { color: highlightColors.neonPink, fontFamily: 'Lato_700Bold', fontSize: RFValue(13), textDecorationLine: 'underline' },
  devHintWrap: { marginTop: 'auto', paddingBottom: hp(4) },
  devHint: { color: 'rgba(255,255,255,0.65)', fontFamily: 'Lato_400Regular', fontSize: RFValue(12) },
});

