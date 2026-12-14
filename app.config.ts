import type { ExpoConfig } from 'expo/config';

/**
 * The single source of app configuration.
 *
 * This used to be split across app.json and this file, and the two had
 * drifted: this file replaced app.json's whole `ios` block, so the bundle ID a
 * build would actually have used was the placeholder
 * `com.anonymous.workoutlogger`, not the `com.mtsegaye.grynd` app.json showed.
 * app.json is gone so that cannot happen again — check the resolved config
 * with `npx expo config`.
 */

const APP_ENV = process.env.APP_ENV ?? 'development';

/** Permanent once published to either store. */
const BUNDLE_ID = 'com.mtsegaye.grynd';

/** `surface-0` (src/shared/theme/colors.ts). Kept literal: this file runs in
 *  Node at config time and must not import app code. */
const SURFACE_0 = '#0A0A0A';

const config: ExpoConfig = {
  name: 'Grynd',
  slug: 'grynd',
  version: '1.0.0',
  // Not renamed to match the app: Supabase email sign-in redirects to
  // `workout-logger://auth-callback` (src/features/auth/store/authStore.ts),
  // so changing it would break native sign-in until the Supabase redirect
  // allow-list was updated too.
  scheme: 'workout-logger',
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  backgroundColor: SURFACE_0,
  icon: './assets/icon.png',
  assetBundlePatterns: ['**/*'],
  ios: {
    bundleIdentifier: BUNDLE_ID,
    // Phone only: shipping iPad support means iPad screenshots and an iPad
    // review pass, for a layout designed around one-handed phone use.
    supportsTablet: false,
    backgroundColor: SURFACE_0,
    // The app's only network traffic is HTTPS to Supabase, which is exempt;
    // declaring it here skips the export-compliance question on every upload.
    config: { usesNonExemptEncryption: false },
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: SURFACE_0,
    },
    predictiveBackGestureEnabled: false,
    softwareKeyboardLayoutMode: 'resize',
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/favicon.png',
  },
  extra: {
    appEnv: APP_ENV,
  },
  plugins: [
    'expo-router',
    // Replaces the top-level `splash` key, which pointed at the full app icon
    // (then a 1254 px, 1.3 MB image with a baked-in tile). The image is the
    // mark alone; imageWidth matches LAUNCH_MARK_WIDTH in
    // src/shared/components/LaunchMark.tsx so the hand-off does not jump.
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: SURFACE_0,
      },
    ],
    // Config plugins that `expo install` asks for but cannot write into a dynamic
    // config: expo-font and expo-sharing from SDK 55, expo-status-bar from SDK 56.
    'expo-font',
    'expo-sharing',
    'expo-status-bar',
  ],
};

export default config;
