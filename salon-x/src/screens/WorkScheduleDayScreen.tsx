import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { DayId } from "../data/types";
import { useWorkSchedule } from "../context/WorkScheduleContext";
import { colors } from "../theme";
import { ms, vs } from "../utils/responsive";

const DAY_LABEL: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

function isDayId(x: string): x is DayId {
  return ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].includes(x);
}

export function WorkScheduleDayScreen() {
  const router = useRouter();
  const { day } = useLocalSearchParams<{ day?: string | string[] }>();
  const raw = Array.isArray(day) ? day[0] : day;
  const dayId = raw && isDayId(raw) ? raw : "mon";
  const { schedule, getDisplayValue } = useWorkSchedule();
  const row = schedule[dayId];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{DAY_LABEL[dayId] ?? dayId}</Text>
        <View style={{ width: 48 }} />
      </View>
      <View style={styles.body}>
        <Text style={styles.line}>Summary: {getDisplayValue(dayId)}</Text>
        {row ? (
          <>
            <Text style={styles.line}>Available: {row.available ? "Yes" : "No"}</Text>
            <Text style={styles.line}>
              Hours: {row.startTime} – {row.endTime}
            </Text>
          </>
        ) : null}
        <Text style={styles.hint}>Edit controls can be wired to persist schedule changes to the API.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#000" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: ms(16),
    paddingVertical: vs(12),
  },
  back: { color: colors.brand, fontSize: ms(16) },
  title: { color: "#fff", fontSize: ms(18), fontWeight: "700" },
  body: { paddingHorizontal: ms(20), paddingTop: vs(16), gap: vs(8) },
  line: { color: "#ccc", fontSize: ms(15) },
  hint: { color: "#666", fontSize: ms(13), marginTop: vs(24), lineHeight: ms(18) },
});
