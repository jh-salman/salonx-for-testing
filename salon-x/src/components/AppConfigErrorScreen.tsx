import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Platform,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { colors, highlightColors } from "../theme";
import { haptics } from "../utils/haptics";
import { ms } from "../utils/responsive";

export type AppConfigErrorKind = "missing_base" | "network";

type Props = {
  kind: AppConfigErrorKind;
  onRetry: () => void;
  /** __DEV__ only: resolved API base so you can verify it matches your running server (port, LAN IP, etc.). */
  apiBaseUrlForDebug?: string;
};

function CloudOffIcon({ size = 72 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19.35 10.04C18.67 6.59 15.64 4 12 4c-1.48 0-2.85.43-4.01 1.17l1.46 1.46C10.21 6.23 11.08 6 12 6c3.04 0 5.5 2.46 5.5 5.5v.5h1.5c1.66 0 3 1.34 3 3 0 1.13-.64 2.11-1.56 2.62l1.45 1.45C23.16 18.16 24 16.68 24 15c0-2.64-2.05-4.78-4.65-4.96zM3 5.27l2.75 2.74C4.27 9.03 3 10.64 3 12.5 3 14.99 4.99 17 7.5 17h8.73l2 2H7.5C3.91 19 1 16.09 1 12.5c0-2.09 1.01-3.95 2.58-5.09L1 3.27 2.28 2 21 20.73 19.73 22 3 5.27z"
        fill={highlightColors.neonPink}
        fillOpacity={0.9}
      />
    </Svg>
  );
}

const COPY: Record<
  AppConfigErrorKind,
  { title: string; body: string; hint: string }
> = {
  missing_base: {
    title: "Salon server not set up",
    body:
      "This app needs a connection to your salon’s system. Ask your administrator to finish setup, or try again after the server address is configured.",
    hint: "If you’re setting this up yourself, add your API URL to the app configuration and restart.",
  },
  network: {
    title: "We can’t reach the salon",
    body:
      "Check your Wi‑Fi or cellular connection. If you’re online and still see this, the salon server may be starting up or temporarily unavailable.",
    hint:
      "If your API runs on this computer: use the same port as the server (default 4009), set EXPO_PUBLIC_API_URL in salon-x/.env, then fully restart Expo (stop Metro and run again). On a physical phone use your computer’s LAN IP, not localhost.",
  },
};

export function AppConfigErrorScreen({ kind, onRetry, apiBaseUrlForDebug }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const copy = COPY[kind];

  const handleRetry = () => {
    void haptics.medium();
    onRetry();
  };

  const cardWidth = Math.min(width - ms(48), 400);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <LinearGradient
        colors={["#0A0612", "#12081A", colors.background]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Soft accent glow */}
      <View style={styles.glowPink} pointerEvents="none" />
      <View style={styles.glowBlue} pointerEvents="none" />

      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + ms(24),
            paddingBottom: insets.bottom + ms(24),
            paddingHorizontal: ms(24),
          },
        ]}
      >
        <Image
          source={require("../../assets/salonx.png")}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="SalonX"
        />

        <CloudOffIcon size={ms(72)} />

        <BlurView
          intensity={Platform.OS === "ios" ? 48 : 32}
          tint="dark"
          {...(Platform.OS === "android"
            ? { experimentalBlurMethod: "dimezisBlurView" as const }
            : {})}
          style={[styles.card, { width: cardWidth, maxWidth: "100%" }]}
        >
          <View style={styles.cardInner}>
            <Text style={styles.kicker}>Connection</Text>
            <Text style={styles.title}>{copy.title}</Text>
            <Text style={styles.body}>{copy.body}</Text>
            <Text style={styles.hint}>{copy.hint}</Text>

            {typeof __DEV__ !== "undefined" && __DEV__ && apiBaseUrlForDebug ? (
              <Text style={styles.debugUrl} selectable>
                Dev — API base: {apiBaseUrlForDebug}
                {"\n"}GET {apiBaseUrlForDebug}/api/app-config
              </Text>
            ) : null}

            <Pressable
              onPress={handleRetry}
              style={({ pressed }) => [
                styles.cta,
                pressed && styles.ctaPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Try again"
            >
              <LinearGradient
                colors={[highlightColors.neonPink, "#C915A8"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaGradient}
              >
                <Text style={styles.ctaText}>Try again</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </BlurView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  glowPink: {
    position: "absolute",
    top: "8%",
    alignSelf: "center",
    width: ms(280),
    height: ms(280),
    borderRadius: ms(140),
    backgroundColor: highlightColors.neonPink,
    opacity: 0.07,
  },
  glowBlue: {
    position: "absolute",
    bottom: "15%",
    right: "-10%",
    width: ms(200),
    height: ms(200),
    borderRadius: ms(100),
    backgroundColor: highlightColors.neonBlue,
    opacity: 0.06,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: ms(28),
  },
  logo: {
    width: ms(120),
    height: ms(44),
    opacity: 0.95,
  },
  card: {
    borderRadius: ms(20),
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  cardInner: {
    paddingVertical: ms(28),
    paddingHorizontal: ms(24),
    backgroundColor:
      Platform.OS === "android" ? "rgba(15, 20, 25, 0.92)" : "rgba(15, 20, 25, 0.55)",
  },
  kicker: {
    fontFamily: "Lato_700Bold",
    fontSize: ms(11),
    letterSpacing: 1.2,
    color: highlightColors.neonBlue,
    textTransform: "uppercase",
    marginBottom: ms(8),
  },
  title: {
    fontFamily: "Lato_700Bold",
    fontSize: ms(22),
    lineHeight: ms(28),
    color: colors.text.primary,
    marginBottom: ms(12),
  },
  body: {
    fontFamily: "Lato_400Regular",
    fontSize: ms(15),
    lineHeight: ms(22),
    color: colors.text.secondary,
    marginBottom: ms(14),
  },
  hint: {
    fontFamily: "Lato_400Regular",
    fontSize: ms(13),
    lineHeight: ms(19),
    color: colors.text.muted,
    marginBottom: ms(12),
  },
  debugUrl: {
    fontFamily: "Lato_400Regular",
    fontSize: ms(11),
    lineHeight: ms(16),
    color: "rgba(255,255,255,0.45)",
    marginBottom: ms(24),
  },
  cta: {
    borderRadius: ms(14),
    overflow: "hidden",
    alignSelf: "stretch",
  },
  ctaPressed: {
    opacity: 0.88,
  },
  ctaGradient: {
    paddingVertical: ms(16),
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: {
    fontFamily: "Lato_700Bold",
    fontSize: ms(16),
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
});
