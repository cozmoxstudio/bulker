/**
 * Web shim for react-native-health-connect, used only by the click-through harness.
 *
 * The package is a native module; in a browser there is no Health Connect, so
 * initialize() reports false and every read comes back empty. That is the same
 * path a phone without the module takes, which is what the harness should see.
 */
export default {
  initialize: async () => false,
  requestPermission: async () => [],
  getGrantedPermissions: async () => [],
  readRecords: async () => ({ records: [] }),
};
