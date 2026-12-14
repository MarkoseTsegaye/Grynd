import React from 'react';
import { View, Image } from 'react-native';

/**
 * Same width as `imageWidth` in the expo-splash-screen plugin (app.config.ts).
 * Matching it means that on native, when the system splash hands over to this
 * view, the mark stays exactly where it was instead of jumping.
 */
export const LAUNCH_MARK_WIDTH = 160;

/**
 * What the app shows while its fonts load.
 *
 * This used to be an empty dark view: on the PWA, launching showed a blank
 * screen until five font files arrived, then the UI popped in. It now shows the
 * mark. On native the system splash is held over it until the fonts are ready
 * (app/_layout.tsx), so this is mostly the web's launch screen.
 *
 * Plain View and Image — no NativeWind on the Image, no Reanimated — so it
 * renders identically before anything else has initialised.
 */
export function LaunchMark() {
  return (
    <View className="flex-1 bg-surface-0 items-center justify-center">
      <Image
        source={require('../../../assets/splash-icon.png')}
        style={{ width: LAUNCH_MARK_WIDTH, height: LAUNCH_MARK_WIDTH }}
        resizeMode="contain"
        accessibilityLabel="Grynd"
      />
    </View>
  );
}
