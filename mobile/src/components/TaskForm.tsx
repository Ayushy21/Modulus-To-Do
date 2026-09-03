import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { DEFAULT_CATEGORIES } from '../constants/config';
import { colors, fontSize, fontWeight, radius, spacing } from '../theme';
import { TaskInput, TaskPriority } from '../types';
import { TaskFormValues, containsTag, normaliseTagInput, taskSchema } from '../utils/validation';
import { AppButton } from './AppButton';
import { AppInput } from './AppInput';
import { DateTimeField } from './DateTimeField';
import { FilterChip } from './FilterChip';
import { PRIORITY_META } from './PriorityBadge';
import { TagChip } from './TagChip';

interface TaskFormProps {
  /** Prefills the form when editing; omitted when creating. */
  initialValues?: Partial<TaskInput>;
  onSubmit: (values: TaskInput) => void;
  submitLabel: string;
  submitting?: boolean;
  onCancel?: () => void;
}

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

/**
 * The single task form, shared by Add Task and Edit Task.
 *
 * Both screens render this component and differ only in the values they seed it
 * with and what they do on submit, so the fields, validation and layout exist
 * in exactly one place.
 */
export const TaskForm: React.FC<TaskFormProps> = ({
  initialValues,
  onSubmit,
  submitLabel,
  submitting = false,
  onCancel,
}) => {
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    // Validate as the user corrects a field, but not before they first submit.
    mode: 'onTouched',
    defaultValues: {
      title: initialValues?.title ?? '',
      description: initialValues?.description ?? '',
      priority: initialValues?.priority ?? 'medium',
      category: initialValues?.category ?? '',
      tags: initialValues?.tags ?? [],
      scheduledAt: initialValues?.scheduledAt,
      deadline: initialValues?.deadline,
    },
  });

  const [tagDraft, setTagDraft] = useState('');
  const tags = watch('tags');
  const category = watch('category');
  const scheduledAt = watch('scheduledAt');

  const addTag = () => {
    const tag = normaliseTagInput(tagDraft);
    // Silently ignore blank input and case-insensitive duplicates.
    if (!tag || containsTag(tags, tag) || tags.length >= 10) {
      setTagDraft('');
      return;
    }
    setValue('tags', [...tags, tag], { shouldValidate: true });
    setTagDraft('');
  };

  const removeTag = (tag: string) => {
    setValue(
      'tags',
      tags.filter((item) => item !== tag),
      { shouldValidate: true },
    );
  };

  const submit = handleSubmit((values) => {
    onSubmit({
      title: values.title.trim(),
      description: values.description?.trim() || undefined,
      priority: values.priority,
      category: values.category?.trim() || undefined,
      tags: values.tags,
      scheduledAt: values.scheduledAt,
      deadline: values.deadline,
    });
  });

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <Controller
        control={control}
        name="title"
        render={({ field: { value, onChange, onBlur } }) => (
          <AppInput
            label="Title *"
            placeholder="What needs to be done?"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.title?.message}
            leftIcon="format-title"
            maxLength={120}
            returnKeyType="next"
          />
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field: { value, onChange, onBlur } }) => (
          <AppInput
            label="Description"
            placeholder="Add more detail (optional)"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.description?.message}
            multiline
            numberOfLines={4}
            maxLength={2000}
          />
        )}
      />

      <Text style={styles.sectionLabel}>Priority</Text>
      <Controller
        control={control}
        name="priority"
        render={({ field: { value, onChange } }) => (
          <View style={styles.chipRow}>
            {PRIORITIES.map((priority) => (
              <FilterChip
                key={priority}
                label={PRIORITY_META[priority].label}
                icon={PRIORITY_META[priority].icon}
                selected={value === priority}
                accentColor={PRIORITY_META[priority].color}
                onPress={() => onChange(priority)}
              />
            ))}
          </View>
        )}
      />

      <Text style={styles.sectionLabel}>Schedule</Text>
      <View style={styles.dateRow}>
        <Controller
          control={control}
          name="scheduledAt"
          render={({ field: { value, onChange } }) => (
            <DateTimeField
              label="Scheduled"
              icon="calendar-clock"
              value={value}
              onChange={onChange}
              error={errors.scheduledAt?.message}
            />
          )}
        />
      </View>

      <Controller
        control={control}
        name="deadline"
        render={({ field: { value, onChange } }) => (
          <DateTimeField
            label="Due"
            icon="flag-outline"
            value={value}
            onChange={onChange}
            error={errors.deadline?.message}
            // A deadline before the scheduled start is nonsensical, so the
            // calendar refuses to offer those days in the first place.
            minimumDate={scheduledAt ? new Date(scheduledAt) : undefined}
            helper="Optional — used for overdue detection and smart sorting"
          />
        )}
      />

      <Text style={styles.sectionLabel}>Category</Text>
      <View style={styles.chipRow}>
        {DEFAULT_CATEGORIES.map((option) => (
          <FilterChip
            key={option}
            label={option}
            selected={category?.toLowerCase() === option.toLowerCase()}
            onPress={() =>
              setValue('category', category?.toLowerCase() === option.toLowerCase() ? '' : option, {
                shouldValidate: true,
              })
            }
          />
        ))}
      </View>

      <Controller
        control={control}
        name="category"
        render={({ field: { value, onChange, onBlur } }) => (
          <AppInput
            placeholder="Or type a custom category"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.category?.message}
            leftIcon="folder-outline"
            maxLength={40}
            containerStyle={styles.customCategory}
          />
        )}
      />

      <Text style={styles.sectionLabel}>Tags</Text>
      <AppInput
        placeholder="Add a tag and press enter"
        value={tagDraft}
        onChangeText={setTagDraft}
        onSubmitEditing={addTag}
        blurOnSubmit={false}
        returnKeyType="done"
        leftIcon="pound"
        maxLength={24}
        error={errors.tags?.message}
        hint={`${tags.length}/10 tags`}
        rightAccessory={
          <Icon
            name="plus-circle"
            size={22}
            color={tagDraft.trim() ? colors.primary : colors.textMuted}
            onPress={addTag}
            suppressHighlighting
          />
        }
      />

      {tags.length > 0 ? (
        <View style={styles.tagRow}>
          {tags.map((tag) => (
            <TagChip key={tag} label={tag} onRemove={() => removeTag(tag)} />
          ))}
        </View>
      ) : null}

      <View style={styles.actions}>
        <AppButton
          label={submitLabel}
          onPress={submit}
          loading={submitting}
          icon="content-save-outline"
        />
        {onCancel ? (
          <AppButton
            label="Cancel"
            variant="ghost"
            onPress={onCancel}
            disabled={submitting}
            style={styles.cancel}
          />
        ) : null}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xxl,
  },
  sectionLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.sm,
    rowGap: spacing.sm,
  },
  dateRow: {
    flexDirection: 'row',
  },
  customCategory: {
    marginTop: spacing.xs,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  actions: {
    marginTop: spacing.md,
  },
  cancel: {
    marginTop: spacing.sm,
  },
});
