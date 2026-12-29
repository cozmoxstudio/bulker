import { registerRootComponent } from 'expo';

import App from './App';
import { startSync } from './sync';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
// The phone keeps its own data; this mirrors it to the server so a wipe or a new
// phone does not lose it. It no-ops until the project's URL and anon key are set.
startSync();

registerRootComponent(App);
