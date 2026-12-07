import React from 'react';
import { View, Text } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Button } from './Button';
import { textRoles } from '../theme/typography';

interface Props {
  icon: IconName;
  /** Short headline. Omit for the terser in-card variant. */
  title?: string;
  /** One or two lines explaining what will fill this space. */
  message: string;
  /** The way out. An empty state without one is a dead end. */
  action?: { label: string; onPress: () => void; icon?: IconName };
  /** `card` drops the icon tile and tightens padding, for use inside a panel. */
  variant?: 'screen' | 'card';
}

/**
 * The app had 19 hand-rolled empty states in three different treatments: 8
 * with an icon, 7 bare text with no icon and no way out, and 2 that rendered
 * nothing at all. Only three offered an action — Home's even told you to go to
 * Splits without giving you a way to get there.
 *
 * The shape here is taken from `app/splits/[splitId].tsx`, which was already
 * the best of them: a tile-backed glyph, a headline, then the explanation.
 */
export function EmptyState({ icon, title, message, action, variant = 'screen' }: Props) {
  const isCard = variant === 'card';

  return (
    <View className={`items-center ${isCard ? 'py-6 px-4' : 'flex-1 justify-center px-8'}`}>
      {!isCard && (
        <View
          className="bg-surface-2 rounded-card items-center justify-center mb-4"
          style={{ width: 52, height: 52 }}
        >
          <Icon name={icon} size={26} color="text-secondary" />
        </View>
      )}
      {isCard && <Icon name={icon} size={24} color="text-secondary" />}

      {title && (
        <Text className={`text-text-primary ${textRoles.cardTitle} text-center ${isCard ? 'mt-2' : ''}`}>
          {title}
        </Text>
      )}
      <Text
        className={`text-text-secondary ${isCard ? textRoles.bodySmall : textRoles.body} text-center ${title ? 'mt-1' : isCard ? 'mt-2' : ''}`}
      >
        {message}
      </Text>

      {action && (
        <View className="mt-5">
          <Button
            label={action.label}
            icon={action.icon}
            onPress={action.onPress}
            variant="secondary"
          />
        </View>
      )}
    </View>
  );
}
