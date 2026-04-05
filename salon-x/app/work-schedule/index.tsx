import { useRouter } from "expo-router";
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { DayId } from "../../src/data/types";
import { colors } from "../../src/theme";
import { ms, vs } from "../../src/utils/responsive";

const DAYS: { id: DayId; label: string }[] = [
  { id: "mon", label: "Monday" },
  { id: "tue", label: "Tuesday" },
  { id: "wed", label: "Wednesday" },
  { id: "thu", label: "Thursday" },
  { id: "fri", label: "Friday" },
  { id: "sat", label: "Saturday" },
  { id: "sun", label: "Sunday" },
];

export default function WorkScheduleIndexRoute() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Work schedule</Text>
        <View style={{ width: 48 }} />
      </View>
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {DAYS.map((d) => (
          <TouchableOpacity
            key={d.id}
            style={styles.row}
            onPress={() => router.push(`/work-schedule/${d.id}`)}
            activeOpacity={0.7}
          >
            <Text style={styles.rowText}>{d.label}</Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
  list: { paddingHorizontal: ms(16), paddingBottom: vs(24), gap: vs(8) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#111",
    borderRadius: ms(12),
    paddingVertical: vs(14),
    paddingHorizontal: ms(16),
  },
  rowText: { color: "#eee", fontSize: ms(16) },
  chevron: { color: "#666", fontSize: ms(22) },
});
