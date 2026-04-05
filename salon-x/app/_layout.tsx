import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Lato_400Regular, Lato_700Bold } from '@expo-google-fonts/lato';
import { InitialDataLoadingOverlay } from '../src/components/InitialDataLoadingOverlay';
import { QueryProvider } from '../src/providers/QueryProvider';
import { AppConfigProvider } from '../src/context/AppConfigContext';
import { EventsProvider } from '../src/context/EventsContext';
import { ClientsProvider } from '../src/context/ClientsContext';
import { CategoriesProvider } from '../src/context/CategoriesContext';
import { DurationResultProvider } from '../src/context/DurationResultContext';
import { WorkScheduleProvider } from '../src/context/WorkScheduleContext';
import { AssignedServicesProvider } from '../src/context/AssignedServicesContext';
import { SecurityProvider } from '../src/context/SecurityContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { RetailCatalogProvider } from '../src/context/RetailCatalogContext';
import { AuthProvider } from '../src/context/AuthContext';

export default function RootLayout() {
  // Fonts should NOT block startup (we show the UI and swap fonts in when ready).
  useFonts({
    Lato_400Regular,
    Lato_700Bold,
  });

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <QueryProvider>
        <View style={{ flex: 1 }}>
            <AuthProvider>
              <AppConfigProvider>
                <RetailCatalogProvider>
                  <WorkScheduleProvider>
                    <AssignedServicesProvider>
                      <SecurityProvider>
                        <DurationResultProvider>
                          <CategoriesProvider>
                              <ClientsProvider>
                                <EventsProvider>
                                  <View style={{ flex: 1 }}>
                                    <GestureHandlerRootView style={{ flex: 1 }}>
                                      <Stack
                                        screenOptions={{
                                          headerShown: false,
                                          contentStyle: { flex: 1, backgroundColor: '#000' },
                                          animation: 'slide_from_right',
                                          fullScreenGestureEnabled: true,
                                        }}
                                      />
                                      <StatusBar style="light" />
                                    </GestureHandlerRootView>
                                    <InitialDataLoadingOverlay />
                                  </View>
                                </EventsProvider>
                              </ClientsProvider>
                          </CategoriesProvider>
                        </DurationResultProvider>
                      </SecurityProvider>
                    </AssignedServicesProvider>
                  </WorkScheduleProvider>
                </RetailCatalogProvider>
              </AppConfigProvider>
            </AuthProvider>
        </View>
        </QueryProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
