import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { SectionList } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useHistory, SessionCard } from '../../src/features/history';
import {
  filterSessionsBySplit,
  getSplitFilters,
} from '../../src/features/history/lib/sessionSummary';
import { groupSessionsByPeriod } from '../../src/features/history/lib/groupSessions';
import { Chip } from '../../src/shared/components/Chip';
import { ScreenHeader } from '../../src/shared/components/ScreenHeader';
import { useTabBarInset } from '../../src/shared/hooks/useTabBarInset';
import { EmptyState } from '../../src/shared/components/EmptyState';
import { SkeletonList } from '../../src/shared/components/Skeleton';
import { showDialog } from '../../src/shared/lib/dialog';
import { formatShortDate } from '../../src/shared/lib/date';
import { textRoles } from '../../src/shared/theme/typography';
import type { WorkoutSession } from '../../src/features/workout/types';

export default function HistoryScreen() {
  const tabInset = useTabBarInset();
  const router = useRouter();
  const { sessions, isLoaded, deleteSession } = useHistory();
  const [splitFilter, setSplitFilter] = useState<string | null>(null);

  const splitNames = useMemo(() => getSplitFilters(sessions), [sessions]);
  const sections = useMemo(
    () => groupSessionsByPeriod(filterSessionsBySplit(sessions, splitFilter)),
    [sessions, splitFilter],
  );

  // Deleting a session propagates to every signed-in device as a sync
  // tombstone, and there is no undo — so it asks first.
  const handleDelete = useCallback(
    (session: WorkoutSession) => {
      showDialog(
        'Delete workout?',
        `${session.splitName} · ${formatShortDate(session.completedAt ?? session.startedAt)} will be removed from every device you're signed in on. This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              void deleteSession(session.id);
            },
          },
        ],
      );
    },
    [deleteSession],
  );

  const header = <ScreenHeader title="History" />;

  if (!isLoaded) {
    return (
      <View className="flex-1 bg-surface-0">
        {header}
        <SkeletonList count={3} />
      </View>
    );
  }

  if (sessions.length === 0) {
    return (
      <View className="flex-1 bg-surface-0">
        {header}
        <EmptyState
          icon="clipboard-text-outline"
          title="No workouts yet"
          message="Finish a session and it shows up here, with every set you logged."
          action={{ label: 'Start a workout', icon: 'play-circle-outline', onPress: () => router.push('/') }}
        />
      </View>
    );
  }

  const listHeader =
    // Split filter — only earns its space once history spans more than one split
    splitNames.length > 1 ? (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 6 }}
      >
        {[null, ...splitNames].map((name) => (
          <Chip
            key={name ?? 'all'}
            label={name ?? 'All'}
            selected={splitFilter === name}
            onPress={() => setSplitFilter(name)}
            accessibilityLabel={name ? `Show ${name} sessions` : 'Show all sessions'}
          />
        ))}
      </ScrollView>
    ) : undefined;

  return (
    <View className="flex-1 bg-surface-0">
      {header}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 + tabInset }}
        showsVerticalScrollIndicator={false}
        // A pinned label would float over the cards it labels on a flat dark
        // surface and read as a rendering glitch.
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <Text className={`text-text-secondary ${textRoles.bodySmall} text-center mt-8`}>
            No {splitFilter} sessions yet.
          </Text>
        }
        renderSectionHeader={({ section }) => (
          <Text className={`text-text-secondary ${textRoles.sectionLabel} mt-2 mb-3`}>
            {section.title}
          </Text>
        )}
        renderItem={({ item: session }) => (
          <SessionCard
            session={session}
            onPress={() => router.push(`/history/${session.id}`)}
            onDelete={() => handleDelete(session)}
          />
        )}
      />
    </View>
  );
}
