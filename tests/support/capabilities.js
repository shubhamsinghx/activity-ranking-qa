/**
 * Appium 2.x Desired Capabilities
 *
 * Defines device/platform configurations for Android and iOS.
 * Update app paths and device names to match your local environment.
 */

const ANDROID_CAPABILITIES = {
  platformName: 'Android',
  'appium:automationName': 'UiAutomator2',
  'appium:deviceName': 'Pixel_7_API_34',
  'appium:platformVersion': '14',
  'appium:app': process.env.ANDROID_APP_PATH || './apps/activity-ranking.apk',
  'appium:appPackage': 'com.example.activityranking',
  'appium:appActivity': '.MainActivity',
  'appium:noReset': false,
  'appium:fullReset': false,
  'appium:newCommandTimeout': 300,
  'appium:autoGrantPermissions': true,
};

const IOS_CAPABILITIES = {
  platformName: 'iOS',
  'appium:automationName': 'XCUITest',
  'appium:deviceName': 'iPhone 15 Pro',
  'appium:platformVersion': '17.4',
  'appium:app': process.env.IOS_APP_PATH || './apps/ActivityRanking.app',
  'appium:bundleId': 'com.example.activityranking',
  'appium:noReset': false,
  'appium:fullReset': false,
  'appium:newCommandTimeout': 300,
  'appium:autoAcceptAlerts': true,
};

const APPIUM_SERVER = {
  hostname: 'localhost',
  port: 4723,
  path: '/wd/hub',
};

// Filter platforms based on the PLATFORM env var set in package.json scripts.
// If PLATFORM isn't set, default to running both.
const ALL_PLATFORMS = [
  { name: 'Android', capabilities: ANDROID_CAPABILITIES },
  { name: 'iOS', capabilities: IOS_CAPABILITIES },
];

function getTargetPlatforms() {
  const env = (process.env.PLATFORM || '').toLowerCase();
  if (env === 'android') return ALL_PLATFORMS.filter((p) => p.name === 'Android');
  if (env === 'ios') return ALL_PLATFORMS.filter((p) => p.name === 'iOS');
  return ALL_PLATFORMS; // no filter — run both
}

module.exports = {
  ANDROID_CAPABILITIES,
  IOS_CAPABILITIES,
  APPIUM_SERVER,
  getTargetPlatforms,
};
