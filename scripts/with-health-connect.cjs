const { AndroidConfig, withAndroidManifest, withMainActivity } = require('expo/config-plugins');

const rationale = 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE';
const activityName = '.HealthPermissionsActivity';
const delegate = 'dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate';

module.exports = function withHealthConnect(config) {
  config = withMainActivity(config, mod => {
    let { contents } = mod.modResults;
    if (!contents.includes(`import ${delegate}`)) {
      if (mod.modResults.language !== 'kt' || !contents.includes('super.onCreate(null)')) {
        throw new Error('Could not locate the Kotlin activity startup for Health Connect');
      }
      contents = contents.replace(/^(package .+)$/m, `$1\n\nimport ${delegate}`);
      contents = contents.replace('super.onCreate(null)', 'super.onCreate(null)\n    HealthConnectPermissionDelegate.setPermissionDelegate(this)');
    }
    if (!contents.includes('class HealthPermissionsActivity')) {
      contents += `
class HealthPermissionsActivity : android.app.Activity() {
  override fun onCreate(savedInstanceState: android.os.Bundle?) {
    super.onCreate(savedInstanceState)
    android.app.AlertDialog.Builder(this)
      .setTitle("Health Connect privacy")
      .setMessage("Fitness Tracker reads the step totals and recorded distance you allow. These totals are saved on this device for activity history. Fitness Tracker does not send Health Connect data to Gemini or Open Food Facts. You can revoke access in Health Connect settings.")
      .setPositiveButton(android.R.string.ok) { _, _ -> finish() }
      .setOnCancelListener { finish() }
      .show()
  }
}
`;
    }
    mod.modResults.contents = contents;
    return mod;
  });

  return withAndroidManifest(config, mod => {
    const { getMainApplicationOrThrow, getMainActivityOrThrow } = AndroidConfig.Manifest;
    const application = getMainApplicationOrThrow(mod.modResults);
    const mainActivity = getMainActivityOrThrow(mod.modResults);
    mainActivity['intent-filter'] = (mainActivity['intent-filter'] ?? []).filter(
      filter => !filter.action?.some(action => action.$['android:name'] === rationale),
    );
    application.activity = (application.activity ?? []).filter(activity => activity.$['android:name'] !== activityName);
    application.activity.push({
      $: {
        'android:name': activityName,
        'android:exported': 'true',
        'android:theme': '@android:style/Theme.DeviceDefault.Light.Dialog',
      },
      'intent-filter': [{ action: [{ $: { 'android:name': rationale } }] }],
    });
    const aliasName = 'ViewPermissionUsageActivity';
    application['activity-alias'] = (application['activity-alias'] ?? []).filter(alias => alias.$['android:name'] !== aliasName);
    application['activity-alias'].push({
      $: {
        'android:name': aliasName,
        'android:exported': 'true',
        'android:targetActivity': activityName,
        'android:permission': 'android.permission.START_VIEW_PERMISSION_USAGE',
      },
      'intent-filter': [{
        action: [{ $: { 'android:name': 'android.intent.action.VIEW_PERMISSION_USAGE' } }],
        category: [{ $: { 'android:name': 'android.intent.category.HEALTH_PERMISSIONS' } }],
      }],
    });
    return mod;
  });
};
