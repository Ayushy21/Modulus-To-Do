module.exports = {
  preset: 'react-native',
  setupFiles: ['<rootDir>/jest.setup.js'],
  // These ship untranspiled ESM/Flow and must go through babel like app code.
  // `immer` is pulled in by Redux Toolkit and is ESM-only in its modern builds.
  transformIgnorePatterns: [
    'node_modules/(?!(?:@react-native|react-native|react-native-vector-icons|react-native-safe-area-context|@react-native-community|immer|redux|@reduxjs|reselect|react-redux)/)',
  ],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
};
