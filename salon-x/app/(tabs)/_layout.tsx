import React from 'react';
import { View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { CalendarIcon, PersonIcon, ScissorsIcon, SettingsIcon } from '../../src/components/icons';
import { colors } from '../../src/theme';
import { ms, vs } from '../../src/utils/responsive';
import { useAuth, useTheme } from '../../src/hooks';

export default function TabLayout() {
  const { primaryColor } = useTheme();
  const { isAuthed, authHydrated } = useAuth();

  if (!authHydrated) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  if (!isAuthed) {
    return <Redirect href="/auth/login" />;
  }

  return (
    <Tabs
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: primaryColor,
        tabBarInactiveTintColor: colors.nav.icon,
        tabBarStyle: { backgroundColor: colors.background, height: vs(49), paddingBottom: vs(5), paddingTop: vs(2) },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Stylist',
          tabBarIcon: ({ color, size }) => <ScissorsIcon color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Clients',
          tabBarIcon: ({ color, size }) => <PersonIcon color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ color, size }) => <CalendarIcon color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <SettingsIcon color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
