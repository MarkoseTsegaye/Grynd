import React, { useCallback, useMemo, type RefObject } from 'react';
import { colors } from '../../../shared/theme/colors';
import { View, Text, TouchableOpacity } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetFlatList,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../../shared/components/Icon';
import { textRoles } from '../../../shared/theme/typography';
import { plannedIdOf } from '../lib/previousExerciseOrder';
import type { LoggedExercise } from '../types';

interface Props {
  sheetRef: RefObject<BottomSheetModal | null>;
  exercises: LoggedExercise[];
  currentExerciseIndex: number;
  onSelectExercise: (index: number) => void;
  onChange: (index: number) => void;
  /** Optional — omit to hide the "Add exercise" footer. */
  onAddExercise?: () => void;
  /** Planned exercise id → position it held last time this split was run. */
  previousPositionById?: Map<string, number>;
  /** Omit, or pass false, to hide the reorder action. */
  canUsePreviousOrder?: boolean;
  onUsePreviousOrder?: () => void;
}

type RowState = 'current' | 'completed' | 'upcoming';

function getRowState(index: number, currentIndex: number, setCount: number): RowState {
  if (index === currentIndex) return 'current';
  if (setCount > 0) return 'completed';
  return 'upcoming';
}

function formatSetCount(count: number): string {
  if (count === 0) return '0 sets';
  return count === 1 ? '1 set' : `${count} sets`;
}

export function ExerciseOverviewSheet({
  sheetRef,
  exercises,
  currentExerciseIndex,
  onSelectExercise,
  onChange,
  onAddExercise,
  previousPositionById,
  canUsePreviousOrder,
  onUsePreviousOrder,
}: Props) {
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => ['50%', '85%'], []);
  const total = exercises.length;

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.7} />
    ),
    [],
  );

  const handleSelect = useCallback(
    (index: number) => {
      onSelectExercise(index);
      sheetRef.current?.dismiss();
    },
    [onSelectExercise, sheetRef],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: LoggedExercise; index: number }) => {
      const state = getRowState(index, currentExerciseIndex, item.sets.length);
      const setCountLabel = formatSetCount(item.sets.length);
      const positionLabel = `${index + 1} / ${total}`;
      const previousPosition = previousPositionById?.get(plannedIdOf(item));
      const stateLabel =
        state === 'current' ? 'current' : state === 'completed' ? 'completed' : 'upcoming';

      const rowClass =
        state === 'current'
          ? 'bg-surface-2 border border-accent'
          : state === 'completed'
            ? 'bg-surface-2'
            : 'bg-surface-1';

      return (
        <TouchableOpacity
          className={`py-3 px-4 rounded-lg mb-2 flex-row items-center gap-3 ${rowClass}`}
          onPress={() => handleSelect(index)}
          accessibilityLabel={`${item.exerciseName}, ${positionLabel}, ${setCountLabel}, ${stateLabel}`}
          accessibilityRole="button"
          activeOpacity={0.7}
        >
          <View className="items-center" style={{ width: 26 }}>
            <Text className={`text-text-secondary ${textRoles.captionMono}`}>{index + 1}</Text>
            {/* Where it sat last time — the ghost that makes the reorder
                below legible before you tap it. */}
            {previousPosition !== undefined && (
              <Text
                className={`text-text-secondary ${textRoles.captionMono}`}
                style={{ fontSize: 11 }}
              >
                #{previousPosition}
              </Text>
            )}
          </View>
          <View className="flex-1">
            {/* Upcoming rows were `text-disabled` (#3D3B38 on #141414 = 1.65:1),
                which rendered the exercise name effectively invisible. Dimming
                is carried by `text-secondary` (5.04:1) instead — still clearly
                subordinate to the current row, but readable. */}
            <Text
              className={`${textRoles.bodySmall} ${state === 'current' ? 'text-accent' : state === 'upcoming' ? 'text-text-secondary' : 'text-text-primary'}`}
              numberOfLines={1}
            >
              {item.exerciseName}
            </Text>
            {item.substitutedForExerciseName && (
              <Text className={`text-text-secondary ${textRoles.caption}`} numberOfLines={1}>
                Sub for {item.substitutedForExerciseName}
              </Text>
            )}
          </View>
          <Text
            className={`${textRoles.caption} ${state === 'completed' ? 'text-text-primary' : 'text-text-secondary'}`}
          >
            {setCountLabel}
          </Text>
          {state === 'current' && <Icon name="chevron-right" size={18} color="accent" />}
          {state === 'completed' && (
            <Icon name="check-circle-outline" size={18} color="text-secondary" />
          )}
        </TouchableOpacity>
      );
    },
    [currentExerciseIndex, handleSelect, previousPositionById, total],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      enablePanDownToClose
      bottomInset={insets.bottom}
      onChange={onChange}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors['surface-1'] }}
      handleIndicatorStyle={{ backgroundColor: colors['text-disabled'] }}
    >
      <View accessibilityViewIsModal className="flex-1">
        <View className="px-5 pt-2 pb-3">
          <Text
            className={`text-text-secondary ${textRoles.bodySmall}`}
            accessibilityRole="header"
            accessibilityLabel="All exercises"
          >
            All exercises
          </Text>
        </View>
        {canUsePreviousOrder && onUsePreviousOrder ? (
          <View className="px-5 pb-3">
            <TouchableOpacity
              className="flex-row items-center gap-2 bg-surface-2 rounded-lg px-3 py-2.5"
              onPress={onUsePreviousOrder}
              accessibilityRole="button"
              accessibilityLabel="Use last week's order"
              activeOpacity={0.7}
            >
              <Icon name="sort-variant" size={18} color="accent" />
              <Text className={`flex-1 text-text-primary ${textRoles.bodySmall}`}>
                Use last week&apos;s order
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <BottomSheetFlatList
          data={exercises}
          keyExtractor={(item) => item.exerciseId}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
          ListFooterComponent={
            onAddExercise ? (
              <TouchableOpacity
                className="flex-row items-center justify-center gap-2 bg-surface-2 rounded-lg py-3 mt-2"
                onPress={() => {
                  // Dismiss overview so the add sheet has room to present cleanly.
                  sheetRef.current?.dismiss();
                  onAddExercise();
                }}
                accessibilityRole="button"
                accessibilityLabel="Add an exercise to this workout"
                activeOpacity={0.7}
              >
                <Icon name="plus" size={18} color="accent" />
                <Text className={`text-accent ${textRoles.bodySmall}`}>Add exercise</Text>
              </TouchableOpacity>
            ) : undefined
          }
        />
      </View>
    </BottomSheetModal>
  );
}
