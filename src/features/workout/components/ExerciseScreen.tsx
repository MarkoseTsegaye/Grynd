import React from 'react';
import { colors } from '../../../shared/theme/colors';
import { View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { RestTimerBar } from './RestTimerBar';
import { SetTable } from './SetTable';
import { LogPad } from './LogPad';
import type { LoggedExercise } from '../types';
import type { RestTimerStatus } from '../hooks/useRestTimer';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../../shared/components/Icon';
import { usePrefsStore } from '../../../shared/store/prefsStore';
import { textRoles } from '../../../shared/theme/typography';

interface Props {
  exercise: LoggedExercise;
  exerciseIndex: number;
  totalExercises: number;
  isLastExercise: boolean;
  previousExercise: LoggedExercise | null;

  // Log pad
  weightMode: 'straight' | 'plates';
  padCollapsed: boolean;
  onTogglePad: () => void;
  weightValue: string;
  repValue: string;
  onChangeWeight: (value: string) => void;
  onChangeReps: (value: string) => void;
  computedWeightKg: number;
  plates: Record<number, number>;
  plateList: number[];
  onAddPlate: (weight: number) => void;
  onRemovePlate: (weight: number) => void;
  onClearPlates: () => void;
  onToggleUnit: () => void;
  toFailure: boolean;
  onToggleFailure: () => void;
  rir: number | undefined;
  onChangeRir: (rir: number | undefined) => void;
  notes: string;
  onChangeNotes: (notes: string) => void;
  isUnilateral: boolean;
  setSide: 'left' | 'right';
  onChangeSide: (side: 'left' | 'right') => void;
  onLog: () => void;

  // Sets
  editingSetIndex: number | null;
  onEditSet: (index: number) => void;
  onCancelEdit: () => void;
  onDeleteSet: (index: number) => void;

  onFinish: () => void;
  onCancel: () => void;
  onOpenOverview?: () => void;
  overviewDisabled?: boolean;
  onSubstitute?: () => void;
  substitutionLabel?: string;
  /** 1-based position this exercise held last time this split was run. */
  previousPosition?: number | null;
  renderSwipeable?: (body: React.ReactNode) => React.ReactNode;

  restTimerStatus?: RestTimerStatus;
  restTimerRemainingMs?: number;
  restTimerProgress?: number;
  restTimerVisible?: boolean;
  onRestTimerToggle?: () => void;
  onRestTimerAdjustPlus?: () => void;
  onRestTimerDismiss?: () => void;
}

const MAX_DOTS = 8;

function DotProgress({ current, total }: { current: number; total: number }) {
  let startIdx = 0;

  if (total > MAX_DOTS) {
    const half = Math.floor(MAX_DOTS / 2);
    startIdx = Math.max(0, Math.min(current - half, total - MAX_DOTS));
  }

  const endIdx = Math.min(startIdx + MAX_DOTS, total);
  const dots = Array.from({ length: endIdx - startIdx }, (_, i) => startIdx + i);

  return (
    <View className="flex-row items-center justify-center gap-1.5">
      {dots.map((idx) => {
        const isActive = idx === current;
        const isCompleted = idx < current;
        // Inline style: the active dot is a wider pill, so size is dynamic.
        const width = isActive ? 16 : 5;
        const bg = isActive ? colors.accent : isCompleted ? colors['text-secondary'] : colors['text-disabled'];
        return (
          <View
            key={idx}
            style={{ width, height: 5, borderRadius: 3, backgroundColor: bg }}
          />
        );
      })}
    </View>
  );
}

export function ExerciseScreen({
  exercise, exerciseIndex, totalExercises, isLastExercise, previousExercise,
  weightMode, padCollapsed, onTogglePad,
  weightValue, repValue, onChangeWeight, onChangeReps,
  computedWeightKg, plates, plateList, onAddPlate, onRemovePlate, onClearPlates, onToggleUnit,
  toFailure, onToggleFailure, rir, onChangeRir, notes, onChangeNotes,
  isUnilateral, setSide, onChangeSide,
  onLog,
  editingSetIndex, onEditSet, onCancelEdit, onDeleteSet,
  onFinish, onCancel, onOpenOverview, overviewDisabled,
  onSubstitute, substitutionLabel,
  previousPosition,
  renderSwipeable,
  restTimerStatus, restTimerRemainingMs, restTimerProgress, restTimerVisible,
  onRestTimerToggle, onRestTimerAdjustPlus, onRestTimerDismiss,
}: Props) {
  const { weightUnit } = usePrefsStore();
  const insets = useSafeAreaInsets();
  // On web, SafeAreaView adds insets.top on top of any constant padding, which
  // after viewport-fit=cover came to ~63 px on the iOS PWA — too much space
  // above the header. Bypass its automatic top padding (edges={['bottom']})
  // and set the top explicitly instead.
  //
  // Horizontal gutters deliberately live on the inner View rather than here:
  // SafeAreaView.web rebuilds its own paddingStyle from `style`, so padding
  // set on both would stack and double the inset.
  const webContainerStyle =
    Platform.OS === 'web' ? { paddingTop: insets.top + 4 } : undefined;

  const body = (
    <>
      <View className="flex-row items-center gap-2 mb-1">
        <Text className="flex-1 text-text-primary font-sans-bold text-xl" numberOfLines={1}>
          {exercise.exerciseName}
        </Text>
        {onSubstitute && (
          <TouchableOpacity
            onPress={onSubstitute}
            accessibilityLabel="Substitute exercise"
            accessibilityRole="button"
            activeOpacity={0.7}
            hitSlop={8}
          >
            <Icon name="swap-horizontal" size={20} color="accent" />
          </TouchableOpacity>
        )}
      </View>

      {substitutionLabel && (
        <Text className={`text-text-secondary ${textRoles.caption} mb-1`} numberOfLines={1}>
          {substitutionLabel}
        </Text>
      )}

      <SetTable
        sets={exercise.sets}
        previousSets={previousExercise?.sets ?? []}
        weightUnit={weightUnit}
        editingSetIndex={editingSetIndex}
        onEditSet={onEditSet}
        onDeleteSet={onDeleteSet}
      />
    </>
  );

  return (
    // SafeAreaView writes inset padding into its own style, which can drop the
    // className-derived padding in the merge — so gutters live on an inner
    // View, and on web the top inset is applied explicitly (see above).
    <SafeAreaView
      edges={Platform.OS === 'web' ? ['bottom'] : undefined}
      className="flex-1 bg-surface-0"
      style={webContainerStyle}
    >
      <View className="flex-1 px-4 pt-2 pb-2">
      {/* Header: cancel · progress · finish */}
      <View className="flex-row items-center justify-between mb-2 gap-2">
        <TouchableOpacity
          onPress={onCancel}
          accessibilityLabel="Cancel workout"
          accessibilityRole="button"
          activeOpacity={0.7}
          className="bg-surface-1 rounded-control items-center justify-center w-tap h-tap"
        >
          <Icon name="close" size={18} color="text-secondary" />
        </TouchableOpacity>

        {/* The dots and the "N / N · View all" line are one target now. The
            line alone was the only way into the exercise overview and stood
            ~18 pt tall with no padding — far under the 44 pt minimum for a
            one-handed tap mid-set. */}
        <TouchableOpacity
          onPress={onOpenOverview}
          disabled={overviewDisabled || !onOpenOverview}
          accessibilityLabel="View all exercises"
          accessibilityRole="button"
          activeOpacity={0.7}
          className={`flex-1 items-center justify-center gap-1 min-h-tap ${overviewDisabled ? 'opacity-40' : ''}`}
        >
          <DotProgress current={exerciseIndex} total={totalExercises} />
          <Text className={`text-text-secondary ${textRoles.captionMicroMono}`}>
            {exerciseIndex + 1} / {totalExercises} · View all
          </Text>
        </TouchableOpacity>

        {/* Where this exercise sat last time you ran this split — the same
            idea as SetTable's LAST ghost rows, one level up. It sits beside
            Finish rather than losing the slot to it: in a short split the
            exercise you habitually do first is often the last in the list,
            which is exactly when the ghost is worth seeing. */}
        <View className="flex-row items-center gap-2">
          {previousPosition ? (
            <View
              className="items-center justify-center"
              accessibilityLabel={`Last time this was exercise ${previousPosition}`}
            >
              <Text
                className={`text-text-secondary ${textRoles.metricBold}`}
                style={{ fontSize: 13 }}
              >
                #{previousPosition}
              </Text>
              <Text className={`text-text-secondary ${textRoles.caption}`} style={{ fontSize: 11 }}>
                LAST
              </Text>
            </View>
          ) : null}
          {isLastExercise ? (
            <TouchableOpacity
              className="bg-success rounded-control px-3 flex-row items-center gap-1 h-tap"
              onPress={onFinish}
              accessibilityLabel="Finish workout"
              accessibilityRole="button"
              activeOpacity={0.7}
            >
              <Icon name="flag-checkered" size={16} color="surface-0" />
              <Text className={`text-surface-0 ${textRoles.buttonLabelSmall}`}>Finish</Text>
            </TouchableOpacity>
          ) : !previousPosition ? (
            // Balances the 44 pt cancel button so the progress stays centred.
            <View className="w-tap" />
          ) : null}
        </View>
      </View>

      <View className="flex-1">
        {renderSwipeable ? renderSwipeable(body) : body}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {restTimerVisible &&
          restTimerStatus &&
          restTimerRemainingMs !== undefined &&
          onRestTimerToggle &&
          onRestTimerAdjustPlus &&
          onRestTimerDismiss && (
            <RestTimerBar
              status={restTimerStatus}
              remainingMs={restTimerRemainingMs}
              progress={restTimerProgress ?? 0}
              onToggle={onRestTimerToggle}
              onAdjustPlus={onRestTimerAdjustPlus}
              onDismiss={onRestTimerDismiss}
            />
          )}

        <LogPad
          mode={weightMode}
          collapsed={padCollapsed}
          onToggleCollapsed={onTogglePad}
          weightValue={weightValue}
          repValue={repValue}
          weightUnit={weightUnit}
          onChangeWeight={onChangeWeight}
          onChangeReps={onChangeReps}
          computedWeightKg={computedWeightKg}
          plates={plates}
          plateList={plateList}
          onAddPlate={onAddPlate}
          onRemovePlate={onRemovePlate}
          onClearPlates={onClearPlates}
          onToggleUnit={onToggleUnit}
          toFailure={toFailure}
          onToggleFailure={onToggleFailure}
          rir={rir}
          onChangeRir={onChangeRir}
          notes={notes}
          onChangeNotes={onChangeNotes}
          isUnilateral={isUnilateral}
          setSide={setSide}
          onChangeSide={onChangeSide}
          isEditing={editingSetIndex !== null}
          onLog={onLog}
          onCancelEdit={onCancelEdit}
        />
      </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}
