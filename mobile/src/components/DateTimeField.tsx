import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing } from '../theme';
import { combineDateAndTime, formatDate, formatTime, toDate } from '../utils/date';

interface DateTimeFieldProps {
  label: string;
  /** ISO string, or undefined when nothing is set. */
  value?: string;
  onChange: (value: string | undefined) => void;
  icon?: string;
  error?: string;
  helper?: string;
  minimumDate?: Date;
}

type PickerMode = 'date' | 'time' | null;

/**
 * Paired date + time picker for one timestamp.
 *
 * Android shows the two native pickers separately, so the field opens the date
 * picker first and then the time picker, merging both into a single value. The
 * whole field can be cleared, since scheduled time and deadline are optional.
 */
export const DateTimeField: React.FC<DateTimeFieldProps> = ({
  label,
  value,
  onChange,
  icon = 'calendar-outline',
  error,
  helper,
  minimumDate,
}) => {
  const [mode, setMode] = useState<PickerMode>(null);
  /** Holds the date chosen in step one until the time is picked in step two. */
  const [draft, setDraft] = useState<Date | null>(null);

  const current = toDate(value);

  const handleChange = (event: DateTimePickerEvent, selected?: Date) => {
    // Dismissing the Android dialog must not commit a value.
    if (event.type === 'dismissed' || !selected) {
      setMode(null);
      setDraft(null);
      return;
    }

    if (mode === 'date') {
      setDraft(selected);
      // Chain straight into the time picker so one tap sets the whole stamp.
      setMode('time');
      return;
    }

    const datePart = draft ?? current ?? new Date();
    onChange(combineDateAndTime(datePart, selected).toISOString());
    setMode(null);
    setDraft(null);
  };

  const openPicker = () => {
    setDraft(null);
    setMode('date');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        onPress={openPicker}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${
          current ? `${formatDate(current)} ${formatTime(current)}` : 'not set'
        }`}
        style={({ pressed }) => [
          styles.field,
          Boolean(error) && styles.fieldError,
          pressed && styles.pressed,
        ]}>
        <Icon
          name={icon}
          size={20}
          color={error ? colors.danger : current ? colors.primary : colors.textMuted}
        />

        <Text style={[styles.value, !current && styles.placeholder]}>
          {current ? `${formatDate(current)} • ${formatTime(current)}` : 'Not set'}
        </Text>

        {current ? (
          <Pressable
            onPress={() => onChange(undefined)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label}`}>
            <Icon name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : (
          <Icon name="chevron-right" size={20} color={colors.textMuted} />
        )}
      </Pressable>

      {error ? (
        <View style={styles.messageRow}>
          <Icon name="alert-circle-outline" size={14} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : helper ? (
        <Text style={styles.helperText}>{helper}</Text>
      ) : null}

      {mode ? (
        <DateTimePicker
          value={draft ?? current ?? new Date()}
          mode={mode}
          is24Hour={false}
          display={Platform.OS === 'android' ? 'default' : 'spinner'}
          minimumDate={mode === 'date' ? minimumDate : undefined}
          onChange={handleChange}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
    flex: 1,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    marginBottom: spacing.xs + 2,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  fieldError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },
  pressed: {
    opacity: 0.9,
  },
  value: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  placeholder: {
    color: colors.textMuted,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs + 2,
  },
  errorText: {
    marginLeft: spacing.xs,
    color: colors.danger,
    fontSize: fontSize.sm,
    flex: 1,
  },
  helperText: {
    marginTop: spacing.xs + 2,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
