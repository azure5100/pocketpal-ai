module.exports = function (api) {
  const cacheKey = api.cache.using(() => {
    const envName =
      process.env.BABEL_ENV || process.env.NODE_ENV || 'development';
    const isE2E = process.env.E2E_BUILD === 'true';
    // Default ON for E2E builds; the onboarding spec sets
    // E2E_SKIP_ONBOARDING=false so the flow actually mounts.
    const skipOnboarding = isE2E && process.env.E2E_SKIP_ONBOARDING !== 'false';
    // fork build: Plus is unlocked unless explicitly requested ON.
    // Upstream defaults the e2e variant to ON (store-gate simulation); for our
    // private builds we want the features usable, so only an explicit
    // PLUS_STORE_GATE=true enables the gate.
    const plusStoreGate = process.env.PLUS_STORE_GATE === 'true';
    return `${envName}:${isE2E}:${skipOnboarding}:${plusStoreGate}`;
  });
  const [envName, e2eFlag, skipFlag, gateFlag] = cacheKey.split(':');
  const isTest = envName === 'test';
  const isE2E = e2eFlag === 'true';
  const skipOnboarding = skipFlag === 'true';
  const plusStoreGate = gateFlag === 'true';

  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [
      ...(!isTest
        ? [
            ['module:react-native-dotenv', {moduleName: '@env'}],
            [
              'transform-define',
              {
                __E2E__: isE2E,
                __E2E_SKIP_ONBOARDING__: skipOnboarding,
                __PLUS_STORE_GATE__: plusStoreGate,
              },
            ],
          ]
        : []),
      ['@babel/plugin-proposal-decorators', {legacy: true}],
      '@babel/plugin-transform-export-namespace-from', //Zod 4 uses modern JavaScript syntax (export * as) that needs to be transformed by Babel
      // 'react-native-reanimated/plugin', // this is not needed in 4.x
      'react-native-worklets/plugin', // must stay last
    ],
    overrides: [
      {
        // Legacy decorators need the class-fields transform, which the Hermes V1 preset skips.
        test: /[/\\]src[/\\]database[/\\]models[/\\]/,
        plugins: [['@babel/plugin-transform-class-properties', {loose: true}]],
      },
    ],
  };
};
