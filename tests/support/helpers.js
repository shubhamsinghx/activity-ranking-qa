/**
 * Shared helpers used across all test files.
 * Handles element lookups, explicit waits, and common user flows
 * like typing in the search field, picking a suggestion, scrolling results, etc.
 */

const TIMEOUTS = {
  AUTOCOMPLETE_APPEAR: 3000,    // Max wait for autocomplete dropdown
  RESULTS_LOAD: 15000,          // Max wait for ranking results to load
  ELEMENT_VISIBLE: 5000,        // Max wait for generic element visibility
  ANIMATION_SETTLE: 500,        // Buffer for UI animations to settle
  PERFORMANCE_THRESHOLD: 500,   // Autocomplete must respond within this (ms)
};

// ---------------------------------------------------------------------------
// Locators
// ---------------------------------------------------------------------------
// Using accessibility IDs (~selector) wherever possible — they work on both
// Android and iOS so we don't need separate locator maps per platform.
// Platform-specific selectors are only used when there's no cross-platform option.

const LOCATORS = {
  // Home screen
  SEARCH_INPUT: '~city-search-input',                   // Accessibility ID
  AUTOCOMPLETE_DROPDOWN: '~autocomplete-dropdown',
  AUTOCOMPLETE_SUGGESTION: '~autocomplete-suggestion',   // Multiple elements
  NO_RESULTS_MESSAGE: '~no-results-message',
  ERROR_MESSAGE: '~error-message',
  RETRY_BUTTON: '~retry-button',
  LOADING_INDICATOR: '~loading-indicator',

  // Results screen
  RESULTS_CONTAINER: '~results-container',
  DAY_CARD: '~day-card',                                 // Multiple elements
  ACTIVITY_NAME: '~activity-name',
  ACTIVITY_RANK: '~activity-rank',
  ACTIVITY_REASONING: '~activity-reasoning',
  DAY_DATE: '~day-date',

  // Platform-specific
  android: {
    BACK_BUTTON: null,  // Hardware back handled via driver.back()
    KEYBOARD_DONE: 'new UiSelector().text("Done")',
  },
  ios: {
    KEYBOARD_DONE: '~Done',
    KEYBOARD_DISMISS_AREA: '~main-content-area',
  },
};

// Supported activities — used for validation assertions
const SUPPORTED_ACTIVITIES = [
  'Skiing',
  'Surfing',
  'Outdoor Sightseeing',
  'Indoor Sightseeing',
];

// ---------------------------------------------------------------------------
// Wait Helpers
// ---------------------------------------------------------------------------

/**
 * Wait for an element to become visible. Polls instead of sleeping.
 */
async function waitForElementVisible(driver, selector, timeout = TIMEOUTS.ELEMENT_VISIBLE) {
  const element = await driver.$(selector);
  await element.waitForDisplayed({ timeout, timeoutMsg: `Element ${selector} not visible after ${timeout}ms` });
  return element;
}

/**
 * Opposite of above — wait for an element to disappear.
 */
async function waitForElementNotVisible(driver, selector, timeout = TIMEOUTS.ELEMENT_VISIBLE) {
  const element = await driver.$(selector);
  await element.waitForDisplayed({
    timeout,
    reverse: true,
    timeoutMsg: `Element ${selector} still visible after ${timeout}ms`,
  });
}

/**
 * Wait until we have at least `minCount` elements matching the selector.
 * Useful for autocomplete suggestions where we need to wait for the list to populate.
 */
async function waitForMultipleElements(driver, selector, minCount = 1, timeout = TIMEOUTS.ELEMENT_VISIBLE) {
  await driver.waitUntil(
    async () => {
      const elements = await driver.$$(selector);
      return elements.length >= minCount;
    },
    {
      timeout,
      timeoutMsg: `Expected at least ${minCount} elements matching ${selector}, but threshold not met after ${timeout}ms`,
    }
  );
  return driver.$$(selector);
}

// ---------------------------------------------------------------------------
// Action Helpers
// ---------------------------------------------------------------------------

/**
 * Tap the search field and type text into it.
 * Includes a brief pause after tapping to let the keyboard animation finish.
 */
async function typeInSearchField(driver, cityText) {
  const searchInput = await waitForElementVisible(driver, LOCATORS.SEARCH_INPUT);
  await searchInput.click();
  // brief pause — keyboard slide-up animation can cause setValue to miss characters
  await driver.pause(TIMEOUTS.ANIMATION_SETTLE);
  await searchInput.setValue(cityText);
}

/**
 * Clear the city search input field.
 *
 * @param {WebdriverIO.Browser} driver
 */
async function clearSearchField(driver) {
  const searchInput = await waitForElementVisible(driver, LOCATORS.SEARCH_INPUT);
  await searchInput.clearValue();
}

/**
 * Find and tap a specific suggestion in the autocomplete dropdown.
 * Iterates through visible suggestions and taps the one matching `suggestionText`.
 */
async function selectAutocompleteSuggestion(driver, suggestionText) {
  // Wait for suggestions to appear
  const suggestions = await waitForMultipleElements(
    driver,
    LOCATORS.AUTOCOMPLETE_SUGGESTION,
    1,
    TIMEOUTS.AUTOCOMPLETE_APPEAR
  );

  let targetSuggestion = null;
  for (const suggestion of suggestions) {
    const text = await suggestion.getText();
    if (text.includes(suggestionText)) {
      targetSuggestion = suggestion;
      break;
    }
  }

  if (!targetSuggestion) {
    throw new Error(`Autocomplete suggestion "${suggestionText}" not found in dropdown`);
  }

  await targetSuggestion.click();
  // Wait for autocomplete to dismiss after selection
  await driver.pause(TIMEOUTS.ANIMATION_SETTLE);
}

/**
 * Convenience: types the first 3 chars of a city, waits for autocomplete,
 * and taps the matching suggestion. Used as setup in most ranking tests.
 */
async function searchAndSelectCity(driver, cityName) {
  // Type the first 3 characters to trigger autocomplete
  const searchPrefix = cityName.split(',')[0].substring(0, 3);
  await typeInSearchField(driver, searchPrefix);

  // Wait for and select the matching suggestion
  await selectAutocompleteSuggestion(driver, cityName);
}

/**
 * Wait for ranking results to load. Watches for the loading spinner to
 * appear and then vanish, then confirms the results container is visible.
 */
async function waitForResultsToLoad(driver) {
  // First, wait for loading indicator to appear (confirms request was triggered)
  try {
    await waitForElementVisible(driver, LOCATORS.LOADING_INDICATOR, 3000);
  } catch {
    // Sometimes loading is so fast the spinner never visibly appears — that's fine
  }

  // Then wait for loading indicator to disappear
  await waitForElementNotVisible(driver, LOCATORS.LOADING_INDICATOR, TIMEOUTS.RESULTS_LOAD);

  // Confirm results container is now visible
  await waitForElementVisible(driver, LOCATORS.RESULTS_CONTAINER, TIMEOUTS.ELEMENT_VISIBLE);
}

/**
 * Scroll down within the results container to reveal more day cards.
 * Uses platform-appropriate gesture — Android and iOS have different scroll APIs.
 */
async function scrollDownResults(driver) {
  const resultsContainer = await driver.$(LOCATORS.RESULTS_CONTAINER);
  const isIOS = (await driver.capabilities).platformName?.toLowerCase() === 'ios';

  if (isIOS) {
    await driver.execute('mobile: scroll', {
      elementId: resultsContainer.elementId,
      direction: 'down',
    });
  } else {
    await driver.execute('mobile: scrollGesture', {
      elementId: resultsContainer.elementId,
      direction: 'down',
      percent: 0.75,
    });
  }
}

/**
 * Get all day card elements from the results.
 *
 * @param {WebdriverIO.Browser} driver
 * @returns {WebdriverIO.Element[]}
 */
async function getAllDayCards(driver) {
  return driver.$$(LOCATORS.DAY_CARD);
}

/**
 * Check if the soft keyboard is currently visible.
 *
 * @param {WebdriverIO.Browser} driver
 * @returns {boolean}
 */
async function isKeyboardVisible(driver) {
  return driver.isKeyboardShown();
}

module.exports = {
  TIMEOUTS,
  LOCATORS,
  SUPPORTED_ACTIVITIES,
  waitForElementVisible,
  waitForElementNotVisible,
  waitForMultipleElements,
  typeInSearchField,
  clearSearchField,
  selectAutocompleteSuggestion,
  searchAndSelectCity,
  waitForResultsToLoad,
  scrollDownResults,
  getAllDayCards,
  isKeyboardVisible,
};
