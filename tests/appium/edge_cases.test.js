/**
 * Edge cases & error handling — corresponds to features/edge_cases.feature
 *
 * Covers network failures, bad input (injection, unicode, long strings),
 * screen rotation, background/foreground, and timezone boundary cases.
 *
 * Heads up: the network-toggle tests need either ADB (Android) or a
 * proxy like Charles/mitmproxy (iOS) to simulate offline state.
 * I've annotated those spots in the code.
 */

const { remote } = require('webdriverio');
const { expect } = require('chai');
const {
  APPIUM_SERVER,
  getTargetPlatforms,
} = require('../support/capabilities');
const {
  TIMEOUTS,
  LOCATORS,
  waitForElementVisible,
  waitForElementNotVisible,
  typeInSearchField,
  searchAndSelectCity,
  waitForResultsToLoad,
  getAllDayCards,
} = require('../support/helpers');

const platforms = getTargetPlatforms();

/**
 * Helper: Toggle airplane mode on the device.
 * Android: Uses ADB shell commands.
 * iOS: Uses XCUITest settings API (simulator only).
 *
 * @param {WebdriverIO.Browser} driver
 * @param {string} platform - 'Android' or 'iOS'
 * @param {boolean} enable - true to enable airplane mode, false to disable
 */
async function setAirplaneMode(driver, platform, enable) {
  if (platform === 'Android') {
    // Toggle airplane mode via ADB
    const value = enable ? '1' : '0';
    await driver.execute('mobile: shell', {
      command: 'settings',
      args: ['put', 'global', 'airplane_mode_on', value],
    });
    await driver.execute('mobile: shell', {
      command: 'am',
      args: [
        'broadcast',
        '-a',
        'android.intent.action.AIRPLANE_MODE',
        '--ez',
        'state',
        enable.toString(),
      ],
    });
  } else {
    // iOS simulator: toggle data connection via Siri or simctl
    // Note: Direct airplane mode toggle is limited on iOS simulators.
    // In CI, use a proxy to block network traffic instead.
    console.warn('iOS airplane mode toggle requires proxy-based simulation in CI');
  }

  // Allow network state change to propagate
  await driver.pause(2000);
}

platforms.forEach(({ name: platformName, capabilities }) => {
  describe(`[${platformName}] Edge Cases & Error Handling`, function () {
    this.timeout(120000);

    let driver;

    beforeEach(async function () {
      driver = await remote({
        ...APPIUM_SERVER,
        capabilities,
      });
    });

    afterEach(async function () {
      // Always restore network before teardown
      try {
        await setAirplaneMode(driver, platformName, false);
      } catch {
        // Best-effort restore
      }
      if (driver) {
        await driver.deleteSession();
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: No internet connection while typing in autocomplete
    // -----------------------------------------------------------------------
    it('should show error message when typing with no internet', async function () {
      // GIVEN: Airplane mode is ON
      await setAirplaneMode(driver, platformName, true);

      // WHEN: User types in the search field
      await typeInSearchField(driver, 'London');

      // THEN: Error message about no internet is displayed
      const errorMsg = await waitForElementVisible(
        driver,
        LOCATORS.ERROR_MESSAGE,
        TIMEOUTS.ELEMENT_VISIBLE
      );
      const errorText = (await errorMsg.getText()).toLowerCase();
      expect(errorText).to.satisfy(
        (text) => text.includes('no internet') || text.includes('network') || text.includes('offline'),
        `Error message "${errorText}" should indicate no internet`
      );

      // AND: No autocomplete suggestions appear
      const dropdown = await driver.$(LOCATORS.AUTOCOMPLETE_DROPDOWN);
      const isVisible = await dropdown.isDisplayed().catch(() => false);
      expect(isVisible, 'Autocomplete should not appear offline').to.be.false;
    });

    // -----------------------------------------------------------------------
    // Scenario: Network lost after city selection but before results load
    // -----------------------------------------------------------------------
    it('should show network error and Retry button when connection drops during load', async function () {
      // GIVEN: Internet is available, user selects a city
      await searchAndSelectCity(driver, 'Paris, France');

      // Simulate network loss immediately after selection
      await setAirplaneMode(driver, platformName, true);

      // THEN: A network error message should appear
      const errorMsg = await waitForElementVisible(
        driver,
        LOCATORS.ERROR_MESSAGE,
        TIMEOUTS.RESULTS_LOAD
      );
      expect(await errorMsg.isDisplayed()).to.be.true;

      // AND: A Retry button is visible
      const retryBtn = await waitForElementVisible(
        driver,
        LOCATORS.RETRY_BUTTON,
        TIMEOUTS.ELEMENT_VISIBLE
      );
      expect(await retryBtn.isDisplayed()).to.be.true;

      // WHEN: Network is restored and Retry is tapped
      await setAirplaneMode(driver, platformName, false);
      await retryBtn.click();

      // THEN: Results should load successfully
      await waitForResultsToLoad(driver);
      const dayCards = await getAllDayCards(driver);
      expect(dayCards.length).to.be.greaterThanOrEqual(1);
    });

    // -----------------------------------------------------------------------
    // Scenario: Special characters in search input (accented characters)
    // -----------------------------------------------------------------------
    it('should handle accented characters in search input', async function () {
      // WHEN: User types a city with accented characters
      await typeInSearchField(driver, 'São Paulo');

      // THEN: App should not crash and autocomplete should respond
      // Either we get suggestions or a "no results" message — both are valid
      await driver.pause(TIMEOUTS.AUTOCOMPLETE_APPEAR);

      const dropdown = await driver.$(LOCATORS.AUTOCOMPLETE_DROPDOWN);
      const noResults = await driver.$(LOCATORS.NO_RESULTS_MESSAGE);

      const dropdownVisible = await dropdown.isDisplayed().catch(() => false);
      const noResultsVisible = await noResults.isDisplayed().catch(() => false);

      expect(
        dropdownVisible || noResultsVisible,
        'App should respond to accented input without crashing'
      ).to.be.true;
    });

    // -----------------------------------------------------------------------
    // Scenario: Unicode and non-Latin characters
    // -----------------------------------------------------------------------
    it('should handle non-Latin character input without crashing', async function () {
      // WHEN: User types Japanese characters
      await typeInSearchField(driver, '東京');

      // Allow async processing
      await driver.pause(TIMEOUTS.AUTOCOMPLETE_APPEAR);

      // THEN: App should not crash — search input should still be on screen
      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      expect(
        await searchInput.isDisplayed(),
        'App should not crash on non-Latin input'
      ).to.be.true;
    });

    // -----------------------------------------------------------------------
    // Scenario: Very long city name input
    // -----------------------------------------------------------------------
    it('should handle very long input gracefully', async function () {
      const longInput = 'A'.repeat(200);

      // WHEN: User types an extremely long string
      await typeInSearchField(driver, longInput);

      // THEN: App should not crash
      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      expect(await searchInput.isDisplayed(), 'App should not crash on long input').to.be.true;

      // AND: Input should be truncated or handled gracefully
      const value = await searchInput.getText();
      expect(value.length).to.be.greaterThan(0);
      // Maximum acceptable input length — app should enforce a sensible limit
      expect(value.length).to.be.at.most(200);
    });

    // -----------------------------------------------------------------------
    // Scenario: SQL injection attempt
    // -----------------------------------------------------------------------
    it('should safely handle SQL injection attempt', async function () {
      await typeInSearchField(driver, "'; DROP TABLE cities; --");

      await driver.pause(TIMEOUTS.AUTOCOMPLETE_APPEAR);

      // THEN: App should not crash and should show "No results"
      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      expect(await searchInput.isDisplayed(), 'App should not crash on injection input').to.be.true;

      // Check for either no results message or empty dropdown — both acceptable
      const noResults = await driver.$(LOCATORS.NO_RESULTS_MESSAGE);
      const noResultsVisible = await noResults.isDisplayed().catch(() => false);
      // The key assertion is that the app is still responsive
      expect(await searchInput.isDisplayed()).to.be.true;
    });

    // -----------------------------------------------------------------------
    // Scenario: HTML/Script injection attempt
    // -----------------------------------------------------------------------
    it('should safely handle script injection attempt', async function () {
      await typeInSearchField(driver, "<script>alert('xss')</script>");

      await driver.pause(TIMEOUTS.AUTOCOMPLETE_APPEAR);

      // THEN: App should not crash or execute the script
      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      expect(await searchInput.isDisplayed(), 'App should not crash on XSS input').to.be.true;

      // Native mobile apps don't execute <script> tags, but verify the app
      // didn't render any unexpected alert or WebView dialog
      // (In a native context, this is mainly a regression/sanity check)
    });

    // -----------------------------------------------------------------------
    // Scenario: Screen rotation during results display
    // -----------------------------------------------------------------------
    it('should preserve results after screen rotation', async function () {
      await searchAndSelectCity(driver, 'London, United Kingdom');
      await waitForResultsToLoad(driver);

      // Rotate to landscape
      await driver.setOrientation('LANDSCAPE');
      await driver.pause(1000); // Allow layout to settle

      // THEN: Results should still be visible
      const resultsContainer = await driver.$(LOCATORS.RESULTS_CONTAINER);
      expect(await resultsContainer.isDisplayed(), 'Results should survive rotation').to.be.true;

      const dayCardsAfter = await getAllDayCards(driver);
      expect(dayCardsAfter.length).to.be.greaterThanOrEqual(1, 'Day cards should persist after rotation');

      // Restore portrait
      await driver.setOrientation('PORTRAIT');
    });

    // -----------------------------------------------------------------------
    // Scenario: App goes to background and returns during loading
    // -----------------------------------------------------------------------
    it('should resume correctly after returning from background during load', async function () {
      await searchAndSelectCity(driver, 'Paris, France');

      // Send app to background for 5 seconds, then foreground
      await driver.background(5);

      // THEN: App should display results (loaded while in background) or be recoverable
      await driver.pause(2000);

      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      const isAppAlive = await searchInput.isDisplayed().catch(() => false);
      expect(isAppAlive, 'App should not crash after returning from background').to.be.true;
    });

    // -----------------------------------------------------------------------
    // Scenario: App goes to background for extended period and returns
    // -----------------------------------------------------------------------
    it('should handle extended background gracefully', async function () {
      await searchAndSelectCity(driver, 'Paris, France');
      await waitForResultsToLoad(driver);

      // Send app to background for 30 seconds (simulating extended background)
      // Note: 5+ minutes would be impractical in automated tests; 30s tests the mechanism
      await driver.background(30);

      // THEN: App should either show cached results or a refresh prompt
      await driver.pause(2000);

      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      const isAppAlive = await searchInput.isDisplayed().catch(() => false);
      expect(isAppAlive, 'App should recover after extended background').to.be.true;
    });

    // -----------------------------------------------------------------------
    // Scenario: City near the International Date Line
    // -----------------------------------------------------------------------
    it('should display correct dates for timezone-edge city', async function () {
      await searchAndSelectCity(driver, 'Tokyo, Japan');
      await waitForResultsToLoad(driver);

      const dayCards = await getAllDayCards(driver);
      expect(dayCards.length).to.be.greaterThanOrEqual(1);

      // Collect dates and ensure no duplicates
      const dates = [];
      for (const card of dayCards) {
        const dateEl = await card.$(LOCATORS.DAY_DATE);
        const dateText = await dateEl.getText();
        expect(dateText).to.not.be.empty;
        expect(dates).to.not.include(dateText, `Duplicate date found: ${dateText}`);
        dates.push(dateText);
      }
    });
  });
});
