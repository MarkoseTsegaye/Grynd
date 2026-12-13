import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastStore, type ToastTone } from '../store/toastStore';
import { textRoles } from '../theme/typography';
import { shadow } from '../theme/elevation';
import { spacing } from '../theme/spacing';

const VISIBLE_MS = 4500;

const TONES: Record<ToastTone, { frame: string; text: string; action: string }> = {
  neutral: { frame: 'bg-surface-2', text: 'text-text-primary', action: 'text-accent' },
  error: { frame: 'bg-danger', text: 'text-surface-0', action: 'text-surface-0' },
  success: { frame: 'bg-success', text: 'text-surface-0', action: 'text-surface-0' },
};

/**
 * The single toast host. Mounted once in the root layout.
 *
 * It sits at the top rather than the bottom because the bottom of the screen
 * that matters most — the active workout — is entirely number pad, and the
 * other two global overlays already live down there.
 */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const current = useToastStore((s) => s.current);
  const dismiss = useToastStore((s) => s.dismiss);

  const id = current?.id;
  useEffect(() => {
    if (!id) return;
    const timer = setTimeout(() => dismiss(id), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [id, dismiss]);

  if (!current) return null;

  const tone = TONES[current.tone];

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: Math.max(insets.top, spacing.md) + spacing.xs,
        left: spacing.md,
        right: spacing.md,
        // Above SyncErrorBanner (100) — a toast is a response to something the
        // user just did, so it outranks an ambient status banner.
        zIndex: 110,
      }}
    >
      {/* Reanimated's Animated.View does not receive NativeWind `className`
          (there is no cssInterop for it), so it carries only the motion and
          the shadow; everything visual lives on the plain View inside. Putting
          the classes on Animated.View rendered a transparent, unpadded strip
          of dark text — measured at bg rgba(0,0,0,0), padding 0. */}
      <Animated.View
        entering={FadeInUp.duration(180)}
        exiting={FadeOutUp.duration(140)}
        style={shadow('overlay')}
      >
      <View
        className={`rounded-control px-4 py-3 flex-row items-center ${tone.frame}`}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Text className={`flex-1 ${textRoles.bodySmall} ${tone.text}`} numberOfLines={3}>
          {current.message}
        </Text>

        {current.action && (
          <TouchableOpacity
            onPress={() => {
              current.action?.onPress();
              dismiss(current.id);
            }}
            className="ml-3"
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={current.action.label}
            activeOpacity={0.7}
          >
            <Text className={`${textRoles.buttonLabelSmall} ${tone.action}`}>
              {current.action.label}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => dismiss(current.id)}
          className="ml-3"
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          activeOpacity={0.7}
        >
          <Text className={`${textRoles.bodySmall} ${tone.text}`}>
            {Platform.OS === 'web' ? '✕' : '×'}
          </Text>
        </TouchableOpacity>
      </View>
      </Animated.View>
    </View>
  );
}
