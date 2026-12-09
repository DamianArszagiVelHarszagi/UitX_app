// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // the @/ alias lives in jsconfig.json, the typescript resolver only reads tsconfig.json by default
    settings: {
      'import/resolver': {
        typescript: { project: 'jsconfig.json' },
      },
    },
  },
]);
