import React, { useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { showDialog } from '../../src/shared/lib/dialog';
import { useRouter } from 'expo-router';
import { useSplitsList, SplitCard } from '../../src/features/splits';
import { useSplitsStore } from '../../src/features/splits';
import { useCycleStore } from '../../src/features/splits/store/cycleStore';
import { useWorkoutStore, isIncompleteActiveSession } from '../../src/features/workout';
import { Icon } from '../../src/shared/components/Icon';
import { CycleStrip } from '../../src/features/splits/components/CycleStrip';
import { buildCycleStrip } from '../../src/features/splits/lib/cycleStrip';
import {
  daysBetween,
  formatRelativeDay,
  getSplitActivity,
} from '../../src/features/splits/lib/splitActivity';
import { getSplitGlyph } from '../../src/features/splits/lib/splitGlyph';
import { useHistory, useHistoryStore } from '../../src/features/history';
import { buildHomeLastSession } from '../../src/features/history/lib/homeLastSession';
import { usePrefsStore } from '../../src/shared/store/prefsStore';
import { Button } from '../../src/shared/components/Button';
import { textRoles } from '../../src/shared/theme/typography';
import { SignInPromptCard, SignInSheet, useSignInPrompt } from '../../src/features/auth';
import { LogWeightSheet, useWeightStore } from '../../src/features/weight';
import { SpeedDialFab } from '../../src/shared/components/SpeedDialFab';
import { Card } from '../../src/shared/components/Card';
import { SyncStatusDot } from '../../src/shared/components/SyncStatusDot';
import { ScreenHeader } from '../../src/shared/components/ScreenHeader';
import { useTabBarInset } from '../../src/shared/hooks/useTabBarInset';
import { layout } from '../../src/shared/theme/spacing';
import { EmptyState } from '../../src/shared/components/EmptyState';
import { SkeletonList } from '../../src/shared/components/Skeleton';
import { useAuth } from '../../src/features/auth';

export default function HomeScreen() {
  const tabInset = useTabBarInset();
  const router = useRouter();
  const { splits, isLoaded } = useSplitsList();
  const { getExercisesForSplit } = useSplitsStore();
  const { sessions } = useHistory();
  const historyLoaded = useHistoryStore((s) => s.isLoaded);
  const loadSessions = useHistoryStore((s) => s.loadSessions);
  const { cycle, isLoaded: cycleLoaded, loadCycle, advanceCycle, setCurrentIndex } =
    useCycleStore();
  const weightUnit = usePrefsStore((s) => s.weightUnit);
  const prefsLoaded = usePrefsStore((s) => s.isLoaded);
  const loadPrefs = usePrefsStore((s) => s.loadPrefs);
  const { isUnconfigured } = useAuth();
  const { shouldShow: shouldShowSignInPrompt, dismiss: dismissSignInPrompt } = useSignInPrompt();
  const signInSheetRef = useRef<BottomSheetModal>(null);
  const weightSheetRef = useRef<BottomSheetModal>(null);
  const weightLoaded = useWeightStore((s) => s.isLoaded);
  const loadWeightEntries = useWeightStore((s) => s.loadEntries);
  const upsertWeightEntry = useWeightStore((s) => s.upsertEntry);
  const {
    loadActiveSession,
    session: activeSession,
    isLoaded: sessionLoaded,
    abandonWorkout,
  } = useWorkoutStore();

  useEffect(() => {
    if (!cycleLoaded) loadCycle();
  }, [cycleLoaded, loadCycle]);

  useEffect(() => {
    if (!sessionLoaded) loadActiveSession();
  }, [sessionLoaded, loadActiveSession]);

  useEffect(() => {
    if (!prefsLoaded) loadPrefs();
  }, [prefsLoaded, loadPrefs]);

  // The speed-dial logs body weight through the shared sheet, which writes the
  // whole entry list — so the store must be hydrated first or a log would
  // clobber existing entries.
  useEffect(() => {
    if (!weightLoaded) loadWeightEntries();
  }, [weightLoaded, loadWeightEntries]);

  useEffect(() => {
    // History drives the sign-in prompt threshold ("≥3 finished
    // workouts"). Loading it on Home means the prompt appears the
    // moment the user qualifies, without waiting for them to open the
    // History tab.
    if (!historyLoaded) loadSessions();
  }, [historyLoaded, loadSessions]);

  if (!isLoaded || !sessionLoaded) {
    return (
      <View className="flex-1 bg-surface-0">
        <ScreenHeader title="Workouts" />
        <SkeletonList count={3} />
      </View>
    );
  }

  const days = cycle?.days ?? [];
  const currentIndex = cycle ? cycle.currentIndex % Math.max(1, days.length) : 0;
  const todayDay = days.length > 0 ? days[currentIndex] : null;
  const todaySplit = todayDay?.type === 'split'
    ? splits.find((s) => s.id === todayDay.splitId)
    : null;

  const stripDays = buildCycleStrip(days, currentIndex, splits);

  const cycleLength = days.length;

  // Last time this split was trained: the top set of each exercise, so the
  // lifter sees what to beat before they even tap Start.
  const lastSession = todaySplit ? buildHomeLastSession(sessions, todaySplit.id, weightUnit) : null;

  // Sitting on the same cycle day for days usually means the cycle drifted
  // out of step with real life, not that the user trained four times.
  const daysOnCurrentDay =
    cycle?.lastAdvancedAt != null ? daysBetween(cycle.lastAdvancedAt, Date.now()) : 0;
  const staleDayHint = daysOnCurrentDay >= 2 ? `${daysOnCurrentDay} days on this day` : null;

  const handlePickCycleDay = (index: number) => {
    const target = stripDays.find((day) => day.index === index);
    if (!target || target.state === 'today') return;
    showDialog(
      `Make day ${target.dayNumber} today?`,
      `${target.label} becomes your current cycle day. Nothing you've logged changes.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Make today', onPress: () => void setCurrentIndex(index) },
      ],
    );
  };

  const handleSkipDay = () => {
    showDialog(
      'Skip today?',
      'The cycle moves on to the next day without logging a workout.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Skip', onPress: () => void advanceCycle() },
      ],
    );
  };

  const cycleStrip =
    stripDays.length > 0 ? (
      <View className="mb-3">
        <CycleStrip days={stripDays} totalDays={cycleLength} onPickDay={handlePickCycleDay} />
      </View>
    ) : null;

  // Any unfinished session, however it was left. The standalone card that
  // used to sit here is gone: ActiveWorkoutBanner now surfaces this from
  // every screen, and a card plus a banner for one session is noise. The
  // Today card's own Resume stays — it is the right affordance when the
  // unfinished workout IS today's split.
  const pausedMatchesToday =
    isIncompleteActiveSession(activeSession) &&
    todayDay?.type === 'split' &&
    todaySplit != null &&
    activeSession.splitId === todaySplit.id;

  const handleResumePausedWorkout = () => {
    if (!activeSession) return;
    router.push(`/workout/${activeSession.splitId}`);
  };

  const startWorkoutForSplit = (targetSplitId: string) => {
    if (
      isIncompleteActiveSession(activeSession) &&
      activeSession.splitId !== targetSplitId
    ) {
      showDialog(
        'Unfinished Workout',
        `You have an unfinished ${activeSession.splitName} workout.`,
        [
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              void abandonWorkout().then(() => {
                router.push(`/workout/${targetSplitId}`);
              });
            },
          },
          {
            text: 'Resume',
            style: 'default',
            onPress: () => {
              router.push(`/workout/${activeSession.splitId}`);
            },
          },
        ],
      );
      return;
    }
    router.push(`/workout/${targetSplitId}`);
  };

  return (
    <View className="flex-1 bg-surface-0">
      <ScreenHeader
        title="Workouts"
        right={!isUnconfigured ? <SyncStatusDot size={9} /> : undefined}
      />

      {/* The tab bar clears the home indicator; this clears the floating
          active-workout banner, which sits over the bottom of the list. */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: layout.scrollBottom * 2 + tabInset }}
      >
        {shouldShowSignInPrompt && (
          <View className="mx-5 mb-4">
            <SignInPromptCard
              onSignIn={() => signInSheetRef.current?.present()}
              onDismiss={() => void dismissSignInPrompt()}
            />
          </View>
        )}

        {/* Today card */}
        <Card variant="raised" className="mx-5 mb-4 px-4 py-4">
          <Text className={`text-text-secondary ${textRoles.sectionLabelCompact} mb-1`}>TODAY</Text>
          {!cycleLoaded ? (
            <Text className={`text-text-secondary ${textRoles.body}`}>Loading...</Text>
          ) : todayDay === null ? (
            <View>
              <Text className={`text-text-secondary ${textRoles.body}`}>No cycle configured.</Text>
              <View className="mt-3">
                <Button
                  label="Set up cycle"
                  icon="sync-circle"
                  variant="secondary"
                  onPress={() => router.push('/cycle')}
                  accessibilityLabel="Set up training cycle"
                />
              </View>
            </View>
          ) : todayDay.type === 'split' ? (
            <>
              {cycleStrip}
              <View className="flex-row items-center gap-2 mb-1">
                <Icon
                  name={getSplitGlyph(todaySplit?.name ?? '')}
                  size={20}
                  color="text-secondary"
                />
                <Text className={`text-text-primary ${textRoles.listTitle}`} numberOfLines={1}>
                  {todaySplit?.name ?? 'Unknown'}
                </Text>
              </View>
              {staleDayHint && (
                <Text className={`text-text-secondary ${textRoles.bodySmall} mb-3`}>
                  {staleDayHint}
                </Text>
              )}
              <View className="flex-row items-center gap-2">
                <View className="flex-1">
                  {/* Starting the session is what this screen is for, so this
                      is one of the few places `primary` is warranted. */}
                  {pausedMatchesToday && activeSession ? (
                    <Button
                      label={`Resume ${activeSession.splitName}`}
                      icon="play-circle-outline"
                      onPress={handleResumePausedWorkout}
                      accessibilityLabel="Resume paused workout"
                    />
                  ) : (
                    <Button
                      label="Start workout"
                      icon="play-circle-outline"
                      onPress={() => todaySplit && startWorkoutForSplit(todaySplit.id)}
                      accessibilityLabel="Start today's workout"
                    />
                  )}
                </View>
                {/* Life happens off-cycle; without this the only way past a
                    day you didn't train was to log a workout you didn't do. */}
                <Button
                  label="Skip"
                  variant="ghost"
                  onPress={handleSkipDay}
                  accessibilityLabel="Skip today and advance the cycle"
                />
              </View>
              {lastSession && (
                <View className="mt-4 pt-4 border-t border-hairline">
                  <Text className={`text-text-secondary ${textRoles.sectionLabelCompact} mb-2`}>
                    {`LAST TIME · ${formatRelativeDay(lastSession.completedAt).toUpperCase()}`}
                  </Text>
                  {lastSession.exercises.slice(0, 4).map((exercise) => (
                    <View
                      key={exercise.exerciseId}
                      className="flex-row items-center justify-between py-1"
                    >
                      <Text
                        className={`flex-1 text-text-primary ${textRoles.body}`}
                        numberOfLines={1}
                      >
                        {exercise.name}
                      </Text>
                      <Text className={`text-text-secondary ${textRoles.body} ml-3`}>
                        {exercise.summary}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </>
          ) : (
            <>
              {cycleStrip}
              <View className="flex-row items-center gap-2 mb-1">
                <Icon name="sleep" size={20} color="text-secondary" />
                <Text className={`text-text-primary ${textRoles.listTitle}`}>Rest day</Text>
              </View>
              {staleDayHint && (
                <Text className={`text-text-secondary ${textRoles.bodySmall} mb-3`}>
                  {staleDayHint}
                </Text>
              )}
              <Button
                label="Mark rest done"
                icon="arrow-right-circle-outline"
                variant="ghost"
                onPress={advanceCycle}
                accessibilityLabel="Mark rest day done"
              />
            </>
          )}
        </Card>

        {/* All Splits section */}
        {splits.length > 0 && (
          <View className="px-5 mb-8">
            <Text className={`text-text-secondary ${textRoles.sectionLabel} mb-3`}>
              All Splits
            </Text>
            {splits.map((split) => (
              <SplitCard
                key={split.id}
                split={split}
                exerciseCount={getExercisesForSplit(split.id).length}
                isToday={todaySplit?.id === split.id}
                lastPerformedLabel={getSplitActivity(sessions, split.id).label}
                onPress={() => startWorkoutForSplit(split.id)}
              />
            ))}
          </View>
        )}

        {splits.length === 0 && (
          <View className="py-16">
            <EmptyState
              icon="dumbbell"
              title="No splits yet"
              message="Build one and it'll show up here, ready to start."
              action={{ label: 'Create a split', icon: 'plus', onPress: () => router.push('/splits') }}
            />
          </View>
        )}
      </ScrollView>

      <SpeedDialFab
        bottomInset={tabInset + layout.scrollBottom}
        startLabel={todaySplit ? 'Start workout' : 'New workout'}
        onStartWorkout={() =>
          todaySplit ? startWorkoutForSplit(todaySplit.id) : router.push('/splits')
        }
        onLogWeight={() => weightSheetRef.current?.present()}
      />

      <LogWeightSheet
        sheetRef={weightSheetRef}
        entry={null}
        onSubmit={async ({ dateKey, weightLbs }) => {
          await upsertWeightEntry({ dateKey, weightLbs });
        }}
      />

      <SignInSheet sheetRef={signInSheetRef} />
    </View>
  );
}
