import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

/**
 * Runs a loader every time the screen comes into focus.
 *
 * Tabs stay mounted in React Navigation, so a plain `useEffect` would fetch
 * once and then show stale data after the user creates or edits a task on
 * another tab. Focus is the right trigger for a list that other screens mutate.
 */
export function useRefreshOnFocus(load: () => void): void {
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
}
