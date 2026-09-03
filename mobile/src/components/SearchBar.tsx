import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, radius, spacing } from '../theme';

interface SearchBarProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
}

/**
 * Search field for the tasks screen. The value is controlled by the caller and
 * debounced there before it becomes a request.
 */
export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search tasks…',
  onClear,
}) => (
  <View style={styles.container}>
    <Icon name="magnify" size={20} color={colors.textMuted} />
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      style={styles.input}
      returnKeyType="search"
      autoCapitalize="none"
      autoCorrect={false}
      selectionColor={colors.primary}
      accessibilityLabel="Search tasks"
    />
    {value.length > 0 ? (
      <Pressable
        onPress={() => (onClear ? onClear() : onChangeText(''))}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Clear search">
        <Icon name="close-circle" size={18} color={colors.textMuted} />
      </Pressable>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  input: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    padding: 0,
  },
});
