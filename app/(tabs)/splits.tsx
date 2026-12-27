import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import DraggableFlatList, { ScaleDecorator } from 'react-native-draggable-flatlist';
import Swipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { useSplitsList, SplitCard } from '../../src/features/splits';
import { useSplitsStore } from '../../src/features/splits';
import { CreateSplitSheet } from '../../src/features/splits/components/CreateSplitSheet';
import { Button } from '../../src/shared/components/Button';
import { shadow } from '../../src/shared/theme/elevation';
import { Icon } from '../../src/shared/components/Icon';
import { ScreenHeader } from '../../src/shared/components/ScreenHeader';
import { useTabBarInset } from '../../src/shared/hooks/useTabBarInset';
import { EmptyState } from '../../src/shared/components/EmptyState';
import { SkeletonList } from '../../src/shared/components/Skeleton';
import { showDialog } from '../../src/shared/lib/dialog';
import { useCycleStore } from '../../src/features/splits/store/cycleStore';
import { useHistory } from '../../src/features/history';
import { getCycleUsage } from '../../src/features/splits/lib/cycleUsage';
import { getSplitActivity } from '../../src/features/splits/lib/splitActivity';
import { STORAGE_KEYS } from '../../src/storage/keys';
import type { Split } from '../../src/features/splits/types';
import { textRoles } from '../../src/shared/theme/typography';

const FLOATING_CTA_HEIGHT = 56;
const FLOATING_CTA_GAP = 12;

export default function SplitsScreen() {
  const tabInset = useTabBarInset();
  const router = useRouter();
  const { splits, isLoaded } = useSplitsList();
  const { getExercisesForSplit, reorderSplits, deleteSplit } = useSplitsStore();
  const { cycle, isLoaded: cycleLoaded, loadCycle } = useCycleStore();
  const { sessions } = useHistory();

  // Without this the cycle is null here and every split reads "not in cycle".
  useEffect(() => {
    if (!cycleLoaded) void loadCycle();
  }, [cycleLoaded, loadCycle]);

  const createSheetRef = useRef<BottomSheetModal>(null);


  // Same registry as History: a ref created inside renderItem is a new object
  // every render, so "close the previously open row" compares against stale refs.
  const swipeableRefs = useRef(new Map<string, SwipeableMethods>());
  const currentOpenId = useRef<string | null>(null);

  // The hint retires itself once either gesture has been used.
  const [showGestureHint, setShowGestureHint] = useState(false);
  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEYS.SPLITS_GESTURE_HINT_SEEN).then((seen) => {
      if (!seen) setShowGestureHint(true);
    });
  }, []);
  const retireGestureHint = useCallback(() => {
    setShowGestureHint((visible) => {
      if (visible) void AsyncStorage.setItem(STORAGE_KEYS.SPLITS_GESTURE_HINT_SEEN, 'true');
      return false;
    });
  }, []);

  // A dialog, not a sheet — the same idiom History's swipe-delete uses. A
  // sheet is somewhere to do something; a destructive yes/no is a question.
  // Either way out closes the row: backing out of a destructive action
  // shouldn't leave it parked on its red button.
  const confirmDeleteSplit = useCallback(
    (split: Split) => {
      const closeRow = () => swipeableRefs.current.get(split.id)?.close();
      showDialog(
        `Delete ${split.name}?`,
        "This removes it from every device you're signed in on and cannot be undone. Any cycle days using this split will be set to rest days.",
        [
          { text: 'Cancel', style: 'cancel', onPress: closeRow },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              closeRow();
              void deleteSplit(split.id);
            },
          },
        ],
      );
    },
    [deleteSplit],
  );

  const handleOpenCreate = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    createSheetRef.current?.present();
  }, []);

  const renderRightActions = useCallback(
    (split: Split) => (
      <TouchableOpacity
        className="bg-danger items-center justify-center rounded-card mb-3"
        style={{ width: 80 }}
        onPress={() => confirmDeleteSplit(split)}
        accessibilityLabel={`Delete ${split.name}`}
        activeOpacity={0.8}
      >
        <Icon name="trash-can-outline" size={24} color="text-primary" />
      </TouchableOpacity>
    ),
    [confirmDeleteSplit],
  );

  const ctaBottomOffset = FLOATING_CTA_GAP + tabInset;
  const listBottomPadding = ctaBottomOffset + FLOATING_CTA_HEIGHT + 16;

  const createSheet = (
    <CreateSplitSheet
      sheetRef={createSheetRef}
      onCreated={(id) => router.push(`/splits/${id}`)}
    />
  );

  if (!isLoaded) {
    return (
      <View className="flex-1 bg-surface-0">
        <ScreenHeader title="Splits" />
        <SkeletonList count={3} />
      </View>
    );
  }

  function renderItem({ item: split, drag, isActive }: { item: Split; drag: () => void; isActive: boolean }) {
    const card = (
      <SplitCard
        split={split}
        exerciseCount={getExercisesForSplit(split.id).length}
        lastPerformedLabel={getSplitActivity(sessions, split.id).label}
        cycleLabel={getCycleUsage(cycle?.days ?? [], split.id).label}
        showNotInCycle={!getCycleUsage(cycle?.days ?? [], split.id).inCycle}
        onDrag={drag}
        onManage={() => router.push(`/splits/${split.id}`)}
      />
    );

    return (
      <ScaleDecorator>
        <View className={isActive ? 'bg-surface-2 rounded-card' : ''}>
          {/* Two pan handlers share this row — the list's drag (armed only by
              the handle's long-press) and the swipe. Suppressing the swipe on
              the row being dragged keeps them from racing mid-drag. */}
          {isActive ? (
            card
          ) : (
            <Swipeable
              ref={(row) => {
                if (row) swipeableRefs.current.set(split.id, row);
                else swipeableRefs.current.delete(split.id);
              }}
              renderRightActions={() => renderRightActions(split)}
              overshootRight={false}
              onSwipeableWillOpen={() => {
                retireGestureHint();
                const openId = currentOpenId.current;
                if (openId && openId !== split.id) {
                  swipeableRefs.current.get(openId)?.close();
                }
                currentOpenId.current = split.id;
              }}
            >
              {card}
            </Swipeable>
          )}
        </View>
      </ScaleDecorator>
    );
  }

  if (splits.length === 0) {
    return (
      <View className="flex-1 bg-surface-0">
        <ScreenHeader title="Splits" />
        {/* One CTA, where the eye already is — the floating button would be a
            second accent target saying the same thing. */}
        <EmptyState
          icon="dumbbell"
          title="No splits yet"
          message="A split is the list of exercises you'll do in one session, in the order you'll do them."
          action={{ label: 'Create your first split', icon: 'plus', onPress: () => void handleOpenCreate() }}
        />
        {createSheet}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface-0">
      <ScreenHeader title="Splits" />

      <DraggableFlatList
        data={splits}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        onDragEnd={({ data }) => {
          retireGestureHint();
          void reorderSplits(data);
        }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: listBottomPadding }}
        ListFooterComponent={
          showGestureHint && splits.length > 1 ? (
            <Text className={`text-text-secondary ${textRoles.caption} text-center pt-1`}>
              Swipe left to delete · hold the handle to reorder
            </Text>
          ) : undefined
        }
      />

      <View
        className="absolute left-5 right-5"
        style={{ bottom: ctaBottomOffset }}
        pointerEvents="box-none"
      >
          {/* Secondary, not primary: creating a split is a once-a-month action,
              and at full accent it was the loudest thing on a screen whose
              actual content — your splits — sat in dim cards above it. */}
          <View style={shadow('floating')}>
            <Button
              label="New split"
              icon="plus"
              variant="secondary"
              onPress={() => void handleOpenCreate()}
              accessibilityLabel="Create new split"
            />
        </View>
      </View>

      {createSheet}

    </View>
  );
}
