import '../src/global.css';
import { colors } from '../src/shared/theme/colors';
import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import { AppState } from 'react-native';
import { usePrefsStore } from '../src/shared/store/prefsStore';
import { useResumeWorkoutPrompt } from '../src/features/workout';
import { useAuthStore } from '../src/features/auth';
import { startSyncEngine, pull as syncPull } from '../src/storage/sync';
import { DevBadge } from '../src/shared/components/DevBadge';
import { SyncErrorBanner } from '../src/shared/components/SyncErrorBanner';
import { ActiveWorkoutBanner } from '../src/features/workout/components/ActiveWorkoutBanner';
import { ToastHost } from '../src/shared/components/Toast';
import { LaunchMark } from '../src/shared/components/LaunchMark';
import * as SplashScreen from 'expo-splash-screen';

// Hold the native splash until fonts load, instead of letting it drop the
// moment JS mounts onto a blank screen. Module scope, so it runs before the
// first render. Rejects only where there is no native splash (web).
SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ duration: 250, fade: true });

const stackHeader = {
  headerShown: true,
  headerStyle: { backgroundColor: colors['surface-1'] },
  headerTintColor: colors['text-primary'],
} as const;

export default function RootLayout() {
  useResumeWorkoutPrompt();

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_700Bold,
  });

  const { loadPrefs } = usePrefsStore();
  const bootstrapAuth = useAuthStore((s) => s.bootstrap);

  useEffect(() => {
    loadPrefs();
  }, [loadPrefs]);

  useEffect(() => {
    // Anonymous bootstrap — see plan-of-record. On first launch this creates
    // a real UID silently so the user can start writing data immediately;
    // on subsequent launches it just restores the persisted session. When
    // Supabase env vars aren't set, this resolves to `status: 'unconfigured'`
    // and every downstream auth call becomes a no-op.
    void bootstrapAuth();

    // Fire and forget — the engine sits idle until auth resolves a UID
    // and does nothing at all when Supabase is unconfigured.
    startSyncEngine();

    // Pull on foreground resume so a device that's been asleep for a
    // while catches up before the user starts editing.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncPull();
    });
    return () => sub.remove();
  }, [bootstrapAuth]);

  // Release the native splash once the UI can draw in its real fonts. Both
  // calls reject only when there is no native splash to control (web), where
  // there is nothing to recover and nothing to tell the user — the LaunchMark
  // below is already on screen.
  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return <LaunchMark />;
  }

  return (
    // SafeAreaProvider is required for SafeAreaView / useSafeAreaInsets to
    // report real insets. Without it they silently resolve to 0, which put
    // content under the notch and clipped the tab bar above the home indicator.
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors['surface-0'] }}>
      <BottomSheetModalProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors['surface-0'] } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="workout/[splitId]"
            options={{
              animation: 'slide_from_bottom',
              gestureEnabled: false,
              headerBackButtonMenuEnabled: false,
            }}
          />
          <Stack.Screen
            name="splits/[splitId]"
            options={{ animation: 'slide_from_right', ...stackHeader, headerTitle: 'Manage Split' }}
          />
          <Stack.Screen
            name="history/[sessionId]"
            options={{ animation: 'slide_from_right', ...stackHeader, headerTitle: 'Session' }}
          />
          <Stack.Screen
            name="cycle"
            options={{ animation: 'slide_from_right', ...stackHeader, headerTitle: 'Training Cycle' }}
          />
          <Stack.Screen
            name="trends/weight"
            options={{ animation: 'slide_from_right', ...stackHeader, headerTitle: 'Body Weight' }}
          />
          <Stack.Screen
            name="progress/volume"
            options={{ animation: 'slide_from_right', ...stackHeader, headerTitle: 'Workout Volume' }}
          />
          <Stack.Screen
            name="progress/exercise/[exerciseId]"
            options={{ animation: 'slide_from_right', ...stackHeader, headerTitle: 'Progress' }}
          />
        </Stack>
        <SyncErrorBanner />
        <ActiveWorkoutBanner />
        <ToastHost />
        <DevBadge />
      </BottomSheetModalProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
