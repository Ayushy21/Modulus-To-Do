/**
 * Jest setup.
 *
 * Native modules have no implementation under Node, so the few the app depends
 * on are replaced with the mocks their packages ship (or a minimal stand-in).
 * Everything else — reducers, utilities, schemas — is plain TypeScript and runs
 * unmocked.
 */

/* eslint-env jest */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock'),
);

// The date/time picker is a native view; the tests never open it.
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');

// Vector icons render a Text node backed by a font file that Jest cannot load.
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
