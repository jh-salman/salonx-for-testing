import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { ms } from "../utils/responsive";

export function AppointmentThumbnail({
  imageUri,
  primaryText,
  secondaryText,
  size = ms(18),
  borderColor = "rgba(255,255,255,0.28)",
}: {
  imageUri?: string | null;
  /** Usually client name. Used to derive initials fallback. */
  primaryText: string;
  /** Optional: service label. Used as a secondary fallback indicator. */
  secondaryText?: string;
  size?: number;
  borderColor?: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  const initials = useMemo(() => {
    const safe = String(primaryText || "").trim();
    if (!safe) return "•";
    const parts = safe.split(/\s+/g).filter(Boolean);
    const a = parts[0]?.[0] ?? "";
    const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
    const out = `${a}${b}`.toUpperCase();
    return out || safe[0]!.toUpperCase();
  }, [primaryText]);

  const serviceInitial = useMemo(() => {
    const safe = String(secondaryText || "").trim();
    return safe ? safe[0]!.toUpperCase() : undefined;
  }, [secondaryText]);

  const canShowImage = Boolean(imageUri && !imageFailed);

  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: size / 2, borderColor }]}>
      {canShowImage ? (
        <Image
          source={{ uri: imageUri as string }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={[styles.fallback, { borderRadius: size / 2 }]}>
          <Text style={[styles.fallbackText, { fontSize: Math.max(9, Math.floor(size * 0.46)) }]} numberOfLines={1}>
            {serviceInitial ?? initials}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
    borderWidth: 1,
    backgroundColor: "rgba(0,0,0,0.22)",
  },
  fallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  fallbackText: {
    color: "#FFFFFF",
    fontWeight: "800",
    letterSpacing: 0.3,
  },
});

