import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Icon } from '../../../shared/components/Icon';
import { textRoles } from '../../../shared/theme/typography';
import { formatSetWeightParts } from '../../../shared/lib/weight';
import { compareSets } from '../../history/lib/compareSetPerformance';
import { SetProgressIndicator } from '../../history/components/SetProgressIndicator';
import { getEffortLabels } from '../lib/effort';
import type { LoggedSet } from '../types';
import { stableSetKeys } from '../lib/stableSetKeys';
import { duration } from '../../../shared/theme/motion';
import Animated, {
  FadeInDown,
  FadeOut,
  LayoutAnimationConfig,
  LinearTransition,
} from 'react-native-reanimated';

const ROW_ENTER = FadeInDown.duration(duration.base);
const ROW_EXIT = FadeOut.duration(duration.fast);
const ROW_LAYOUT = LinearTransition.duration(duration.base);

interface Props {
  sets: LoggedSet[];
  /** Same exercise last session — drives deltas and the ghost target rows. */
  previousSets: LoggedSet[];
  weightUnit: 'kg' | 'lbs';
  editingSetIndex: number | null;
  onEditSet: (index: number) => void;
  onDeleteSet: (index: number) => void;
}

const COL_NUM = 18;
const COL_REPS = 54;
const COL_DELTA = 40;

/**
 * The logged sets as an aligned table rather than wrapping pills, so weights
 * and reps line up in a column you can scan at a glance.
 *
 * Rows past what you've logged are filled with last session's sets as dim
 * "ghosts" — the target you're chasing, in the position you'll log it. That
 * replaces the cramped one-line "Last Aug 11 · 60×6 · 55×7" header.
 */
export function SetTable({
  sets,
  previousSets,
  weightUnit,
  editingSetIndex,
  onEditSet,
  onDeleteSet,
}: Props) {
  const ghostSets = previousSets.slice(sets.length);
  const isEmpty = sets.length === 0 && ghostSets.length === 0;
  const setKeys = stableSetKeys(sets);
  const ghostKeys = stableSetKeys(ghostSets, 'ghost-');

  return (
    <View className="flex-1">
      {/* Column headers */}
      <View className="flex-row items-center gap-2 px-1 pb-1.5">
        <Text className={`text-text-secondary ${textRoles.caption}`} style={{ width: COL_NUM }}>
          #
        </Text>
        <Text className={`flex-1 text-text-secondary ${textRoles.sectionLabel}`} style={{ fontSize: 12 }}>
          Weight
        </Text>
        <Text
          className={`text-text-secondary ${textRoles.sectionLabel} text-right`}
          style={{ width: COL_REPS, fontSize: 12 }}
        >
          Reps
        </Text>
        <View style={{ width: COL_DELTA }} />
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {isEmpty && (
          <Text className={`text-text-secondary ${textRoles.bodySmall} text-center px-6 py-8`}>
            No sets yet — enter a weight and reps below to log your first.
          </Text>
        )}

        {/* Logging a set used to be a hard cut: the new row appeared, the
            ghost it replaced vanished and every row below jumped. Rows now
            fade in, out, and slide into place. `skipEntering` stops the rows
            already there from all animating in when you open an exercise —
            only sets added after mount do. The Animated.View wrappers carry
            no classes (NativeWind does not reach them); rows keep their own. */}
        <LayoutAnimationConfig skipEntering>
          {sets.map((set, i) => (
            <Animated.View
              key={setKeys[i]}
              entering={ROW_ENTER}
              exiting={ROW_EXIT}
              layout={ROW_LAYOUT}
            >
              <LoggedRow
                index={i}
                set={set}
                priorSet={previousSets[i]}
                weightUnit={weightUnit}
                isEditing={editingSetIndex === i}
                onEdit={() => onEditSet(i)}
                onDelete={() => onDeleteSet(i)}
              />
            </Animated.View>
          ))}

          {ghostSets.map((set, i) => (
            <Animated.View
              key={ghostKeys[i]}
              entering={ROW_ENTER}
              exiting={ROW_EXIT}
              layout={ROW_LAYOUT}
            >
              <GhostRow setNumber={sets.length + i + 1} set={set} weightUnit={weightUnit} />
            </Animated.View>
          ))}
        </LayoutAnimationConfig>
      </ScrollView>
    </View>
  );
}

function LoggedRow({
  index,
  set,
  priorSet,
  weightUnit,
  isEditing,
  onEdit,
  onDelete,
}: {
  index: number;
  set: LoggedSet;
  priorSet?: LoggedSet;
  weightUnit: 'kg' | 'lbs';
  isEditing: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const setNumber = index + 1;
  const { weightText, unitLabel, plateBreakdown } = formatSetWeightParts(set, weightUnit);
  const comparison = priorSet ? compareSets(priorSet, set) : null;
  const { toFailure, rirLabel } = getEffortLabels(set.effort);
  const sideLabel = set.side === 'left' ? 'L' : set.side === 'right' ? 'R' : null;
  const hasMeta = !!plateBreakdown || toFailure || !!rirLabel || !!set.notes;

  return (
    <View
      className={`rounded-lg mb-0.5 ${isEditing ? 'bg-accent/[0.07] border border-accent/30' : 'border border-transparent'}`}
    >
      <View className="flex-row items-center gap-2 px-1 py-2">
        <TouchableOpacity
          className="flex-row items-center gap-2 flex-1"
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Set ${setNumber}, ${weightText} ${unitLabel} by ${set.reps} reps — tap to edit`}
          activeOpacity={0.6}
        >
          <Text
            className={`text-text-secondary ${textRoles.metricBold}`}
            style={{ width: COL_NUM, fontSize: 12 }}
          >
            {setNumber}
          </Text>
          <View className="flex-1 flex-row items-baseline gap-1">
            {sideLabel && (
              <Text className={`text-accent ${textRoles.metricBold}`}>{sideLabel}</Text>
            )}
            <Text className={`text-text-primary ${textRoles.metricBody}`}>{weightText}</Text>
            <Text className={`text-text-secondary ${textRoles.caption}`} style={{ fontSize: 11 }}>
              {unitLabel}
            </Text>
          </View>
          <View className="flex-row items-baseline justify-end gap-1" style={{ width: COL_REPS }}>
            <Text className={`text-text-primary ${textRoles.metricBody}`}>{set.reps}</Text>
            <Text className={`text-text-secondary ${textRoles.caption}`} style={{ fontSize: 11 }}>
              ×
            </Text>
          </View>
          <View className="items-end" style={{ width: COL_DELTA }}>
            {comparison && priorSet && (
              <SetProgressIndicator
                setNumber={setNumber}
                prev={priorSet}
                current={set}
                result={comparison}
              />
            )}
          </View>
        </TouchableOpacity>

        {/* Was a 15 pt icon with hitSlop 8 — 31 pt, for a destructive action.
            The real box is now 44 pt; hitSlop is not relied on because its
            web support is not something the PWA can count on. */}
        <TouchableOpacity
          onPress={onDelete}
          accessibilityRole="button"
          accessibilityLabel={`Delete set ${setNumber}`}
          className="min-w-tap min-h-tap items-center justify-center"
          activeOpacity={0.6}
        >
          <Icon name="close-circle" size={15} color="text-secondary" />
        </TouchableOpacity>
      </View>

      {hasMeta && (
        <SetMetaChips
          plateBreakdown={plateBreakdown}
          toFailure={toFailure}
          rirLabel={rirLabel}
          notes={set.notes}
          muted={false}
        />
      )}
    </View>
  );
}

/**
 * The metadata row (plates, failure flag, RIR, notes) rendered under both
 * logged sets and ghost rows. Passing `muted` swaps the color tokens so the
 * ghost variant reads as secondary information rather than competing with
 * the logged rows.
 */
function SetMetaChips({
  plateBreakdown,
  toFailure,
  rirLabel,
  notes,
  muted,
}: {
  plateBreakdown: string | null | undefined;
  toFailure: boolean;
  rirLabel: string | null | undefined;
  notes: string | undefined;
  muted: boolean;
}) {
  const chipBg = muted ? 'bg-surface-2/50' : 'bg-surface-2';
  const chipText = muted ? 'text-text-secondary/80' : 'text-text-secondary';
  const failureText = muted ? 'text-danger/60' : 'text-danger';
  const failureBorder = muted ? 'border-danger/30' : 'border-danger/50';
  const notesText = muted ? 'text-text-secondary/80' : 'text-text-secondary';

  return (
    <View
      className="flex-row items-center flex-wrap gap-1.5 pb-2"
      style={{ paddingLeft: COL_NUM + 12 }}
    >
      {plateBreakdown && (
        <View className={`rounded ${chipBg} px-1.5 py-0.5`}>
          <Text className={`${chipText} ${textRoles.metric}`} style={{ fontSize: 11 }}>
            {plateBreakdown}
          </Text>
        </View>
      )}
      {toFailure && (
        <View className={`rounded border ${failureBorder} px-1.5 py-0.5`}>
          <Text className={`${failureText} ${textRoles.caption}`} style={{ fontSize: 11 }}>
            FAILURE
          </Text>
        </View>
      )}
      {rirLabel && (
        <View className={`rounded ${chipBg} px-1.5 py-0.5`}>
          <Text className={`${chipText} ${textRoles.caption}`} style={{ fontSize: 11 }}>
            {rirLabel}
          </Text>
        </View>
      )}
      {!!notes && (
        <Text
          className={`flex-1 ${notesText} ${textRoles.caption} italic`}
          style={{ fontSize: 11 }}
          numberOfLines={1}
        >
          {notes}
        </Text>
      )}
    </View>
  );
}

function GhostRow({
  setNumber,
  set,
  weightUnit,
}: {
  setNumber: number;
  set: LoggedSet;
  weightUnit: 'kg' | 'lbs';
}) {
  const { weightText, unitLabel, plateBreakdown } = formatSetWeightParts(set, weightUnit);
  const { toFailure, rirLabel } = getEffortLabels(set.effort);
  const sideLabel = set.side === 'left' ? 'L' : set.side === 'right' ? 'R' : null;
  const hasMeta = !!plateBreakdown || toFailure || !!rirLabel || !!set.notes;

  return (
    <View>
      <View
        className="flex-row items-center gap-2 px-1 py-2"
        accessibilityLabel={`Set ${setNumber} target from last session, ${weightText} ${unitLabel} by ${set.reps} reps`}
      >
        <Text
          className={`text-text-secondary/70 ${textRoles.metricBold}`}
          style={{ width: COL_NUM, fontSize: 12 }}
        >
          {setNumber}
        </Text>
        <View className="flex-1 flex-row items-baseline gap-1">
          {sideLabel && (
            <Text className={`text-accent/60 ${textRoles.metricBold}`}>{sideLabel}</Text>
          )}
          <Text className={`text-text-secondary ${textRoles.metricBody}`}>{weightText}</Text>
          <Text className={`text-text-secondary/70 ${textRoles.caption}`} style={{ fontSize: 11 }}>
            {unitLabel}
          </Text>
        </View>
        <View className="flex-row items-baseline justify-end gap-1" style={{ width: COL_REPS }}>
          <Text className={`text-text-secondary ${textRoles.metricBody}`}>{set.reps}</Text>
          <Text className={`text-text-secondary/70 ${textRoles.caption}`} style={{ fontSize: 11 }}>
            ×
          </Text>
        </View>
        <View className="items-end" style={{ width: COL_DELTA }}>
          <Text className={`text-text-secondary ${textRoles.caption}`} style={{ fontSize: 11 }}>
            LAST
          </Text>
        </View>
      </View>
      {hasMeta && (
        <SetMetaChips
          plateBreakdown={plateBreakdown}
          toFailure={toFailure}
          rirLabel={rirLabel}
          notes={set.notes}
          muted
        />
      )}
    </View>
  );
}
