const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = config => withAppBuildGradle(config, mod => {
  const { contents } = mod.modResults;
  const limit = '-DCMAKE_OBJECT_PATH_MAX=240';
  if (contents.includes(limit)) return mod;

  const defaultConfig = '    defaultConfig {';
  if (mod.modResults.language !== 'groovy' || !contents.includes(defaultConfig)) {
    throw new Error('Could not locate the Android Gradle default configuration');
  }
  mod.modResults.contents = contents.replace(defaultConfig, `${defaultConfig}
        if (System.getProperty('os.name').startsWith('Windows')) {
            externalNativeBuild.cmake.arguments "${limit}"
        }`);
  return mod;
});
