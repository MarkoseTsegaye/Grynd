import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import {
  LogWeightSheet,
  WeightSummary,
  getEntryForDateKey,
  useWeightChartData,
  useWeightStore,
} from '../../src/features/weight';
import type { WeightEntry } from '../../src/features/weight';
import { usePrefsStore } from '../../src/shared/store/prefsStore';
import { useAuth } from '../../src/features/auth';
import { Button } from '../../src/shared/components/Button';
import { Icon } from '../../src/shared/components/Icon';
import { SyncStatusDot } from '../../src/shared/components/SyncStatusDot';
import { ScreenHeader } from '../../src/shared/components/ScreenHeader';
import { useTabBarInset } from '../../src/shared/hooks/useTabBarInset';
import { dateKeyToday, formatDisplayDate } from '../../src/shared/lib/date';
import { textRoles } from '../../src/shared/theme/typography';

/**
 * Body-weight tracking. Workout volume and per-exercise momentum used to
 * live here too, but the tab is now focused on weight alone — the deeper
 * progress views remain reachable by deep link.
 */
export default function WeightScreen() {
  const tabInset = useTabBarInset();
  const router = useRouter();
  const weightState = useWeightChartData();
  const upsertEntry = useWeightStore((s) => s.upsertEntry);
  const deleteEntry = useWeightStore((s) => s.deleteEntry);
  const { isUnconfigured } = useAuth();

  const weightUnit = usePrefsStore((s) => s.weightUnit);
  const prefsLoaded = usePrefsStore((s) => s.isLoaded);
  const loadPrefs = usePrefsStore((s) => s.loadPrefs);

  useEffect(() => {
    if (!prefsLoaded) void loadPrefs();
  }, [prefsLoaded, loadPrefs]);

  const sheetRef = useRef<BottomSheetModal>(null);
  const [editingEntry, setEditingEntry] = useState<WeightEntry | null>(null);

  const entries = weightState.status === 'loading' ? [] : weightState.entries;
  const todayEntry = useMemo(
    () => getEntryForDateKey(entries, dateKeyToday()),
    [entries],
  );

  const openLogSheet = useCallback((entry: WeightEntry | null) => {
    setEditingEntry(entry);
    // Let state settle before presenting so the sheet's effect sees it.
    requestAnimationFrame(() => sheetRef.current?.present());
  }, []);

  return (
    <View className="flex-1 bg-surface-0">
      <ScreenHeader
        title="Weight"
        right={!isUnconfigured ? <SyncStatusDot size={9} /> : undefined}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 + tabInset }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-end mb-3">
          <Button
            label={todayEntry ? 'Edit today' : 'Log today'}
            size="sm"
            icon="plus"
            onPress={() => openLogSheet(todayEntry)}
            accessibilityLabel={todayEntry ? "Edit today's weight" : "Log today's weight"}
          />
        </View>

        {weightState.status === 'ready' ? (
          <>
            <WeightSummary
              currentLbs={weightState.currentLbs}
              rolling7dayAvgLbs={weightState.rolling7dayAvgLbs}
              weeklyDelta={weightState.weeklyDelta}
              unit={weightUnit}
              latestLabel={
                todayEntry ? `Today · ${formatDisplayDate(new Date())}` : 'Latest weight'
              }
            />
            <TouchableOpacity
              className="flex-row items-center justify-center gap-1 h-11 -mt-2 mb-4"
              onPress={() => router.push('/trends/weight')}
              accessibilityLabel="See all body weight entries"
              accessibilityRole="button"
              activeOpacity={0.7}
            >
              <Text className={`text-accent ${textRoles.toggleLabel}`}>See all</Text>
              <Icon name="chevron-right" size={16} color="accent" />
            </TouchableOpacity>
          </>
        ) : weightState.status === 'empty' ? (
          <View className="bg-surface-1 rounded-card px-4 py-6 mb-4 items-center">
            <Text className={`text-text-secondary ${textRoles.body} text-center`}>
              Log your first weigh-in to start tracking.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <LogWeightSheet
        sheetRef={sheetRef}
        entry={editingEntry}
        onDismiss={() => setEditingEntry(null)}
        onSubmit={async ({ dateKey, weightLbs }) => {
          await upsertEntry({ dateKey, weightLbs });
        }}
        onDelete={async (id) => {
          await deleteEntry(id);
        }}
      />
    </View>
  );
}
