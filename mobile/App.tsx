/**
 * Modulus Tasks — application root.
 *
 * Provider order matters: SafeAreaProvider must wrap the navigator so screens
 * can read insets, and the Redux Provider must wrap everything because
 * RootNavigator reads auth state to choose which stack to render.
 */
import React from 'react';
import { StatusBar } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RootNavigator } from './src/navigation/RootNavigator';
import { store } from './src/store';
import { colors } from './src/theme';

const App: React.FC = () => (
  <Provider store={store}>
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <RootNavigator />
    </SafeAreaProvider>
  </Provider>
);

export default App;
