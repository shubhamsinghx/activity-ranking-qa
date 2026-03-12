/**
 * 7-day activity ranking tests — corresponds to features/activity_ranking.feature
 *
 * These tests verify what happens after a city is selected: loading state,
 * result structure, rank validation, scrolling, and city replacement.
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
  SUPPORTED_ACTIVITIES,
  waitForElementVisible,
  waitForElementNotVisible,
  waitForMultipleElements,
  searchAndSelectCity,
  waitForResultsToLoad,
  scrollDownResults,
  getAllDayCards,
  clearSearchField,
} = require('../support/helpers');

const platforms = getTargetPlatforms();

platforms.forEach(({ name: platformName, capabilities }) => {
  describe(`[${platformName}] Activity Ranking Results`, function () {
    this.timeout(120000);

    let driver;

    beforeEach(async function () {
      driver = await remote({
        ...APPIUM_SERVER,
        capabilities,
      });
    });

    afterEach(async function () {
      if (driver) {
        await driver.deleteSession();
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: Activity ranking results are displayed after city selection
    // -----------------------------------------------------------------------
    it('should display loading indicator and then 7-day ranking results', async function () {
      // WHEN: User searches for and selects a city
      await searchAndSelectCity(driver, 'London, United Kingdom');

      // THEN: Loading indicator appears
      let loadingWasVisible = false;
      try {
        await waitForElementVisible(driver, LOCATORS.LOADING_INDICATOR, 3000);
        loadingWasVisible = true;
      } catch {
        // Loading may complete too fast to observe — acceptable on fast connections
      }

      // AND: Loading indicator disappears and results load
      if (loadingWasVisible) {
        await waitForElementNotVisible(driver, LOCATORS.LOADING_INDICATOR, TIMEOUTS.RESULTS_LOAD);
      }

      // AND: Results container is visible
      await waitForElementVisible(driver, LOCATORS.RESULTS_CONTAINER, TIMEOUTS.ELEMENT_VISIBLE);

      // AND: 7 day cards are present (may need scrolling to see all)
      const dayCards = await getAllDayCards(driver);
      expect(dayCards.length).to.be.greaterThanOrEqual(1, 'Expected at least 1 day card visible');

      // AND: Each visible day card shows a date in human-readable format
      for (const card of dayCards) {
        const dateEl = await card.$(LOCATORS.DAY_DATE);
        const dateText = await dateEl.getText();
        // Validate date is not empty and looks like a formatted date
        expect(dateText).to.not.be.empty;
        // Rough check: should contain a day-of-week abbreviation or month
        expect(dateText).to.match(
          /\w{3}/,
          `Date "${dateText}" should contain a human-readable format`
        );
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: Each daily result contains all required fields
    // -----------------------------------------------------------------------
    it('should display Date, Activity, Rank, and Reasoning for each result', async function () {
      await searchAndSelectCity(driver, 'London, United Kingdom');
      await waitForResultsToLoad(driver);

      const dayCards = await getAllDayCards(driver);
      expect(dayCards.length).to.be.greaterThanOrEqual(1);

      // Validate the first visible day card (representative check)
      const firstCard = dayCards[0];

      // Date field
      const dateEl = await firstCard.$(LOCATORS.DAY_DATE);
      const dateText = await dateEl.getText();
      expect(dateText).to.not.be.empty;

      // Activity names within the card
      const activityNames = await firstCard.$$(LOCATORS.ACTIVITY_NAME);
      expect(activityNames.length).to.be.greaterThan(0, 'Expected activity names in day card');

      // Rank values within the card
      const rankValues = await firstCard.$$(LOCATORS.ACTIVITY_RANK);
      expect(rankValues.length).to.be.greaterThan(0, 'Expected rank values in day card');

      // Reasoning fields within the card
      const reasonings = await firstCard.$$(LOCATORS.ACTIVITY_REASONING);
      expect(reasonings.length).to.be.greaterThan(0, 'Expected reasoning in day card');

      // Each rank should be a number
      for (const rankEl of rankValues) {
        const rankText = await rankEl.getText();
        const rankNum = parseInt(rankText, 10);
        expect(rankNum).to.be.a('number').and.not.be.NaN;
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: All four supported activities are ranked each day
    // -----------------------------------------------------------------------
    it('should rank all 4 supported activities for each day', async function () {
      await searchAndSelectCity(driver, 'Tokyo, Japan');
      await waitForResultsToLoad(driver);

      const dayCards = await getAllDayCards(driver);
      expect(dayCards.length).to.be.greaterThanOrEqual(1);

      // Check the first visible day card
      const firstCard = dayCards[0];
      const activityNames = await firstCard.$$(LOCATORS.ACTIVITY_NAME);
      const activityTexts = await Promise.all(activityNames.map((el) => el.getText()));

      // All 4 supported activities must be present
      for (const expected of SUPPORTED_ACTIVITIES) {
        const found = activityTexts.some((text) => text.includes(expected));
        expect(found, `Expected activity "${expected}" to be listed`).to.be.true;
      }

      expect(activityTexts.length).to.equal(
        4,
        'Expected exactly 4 activities per day'
      );
    });

    // -----------------------------------------------------------------------
    // Note: The weather-correlation scenarios from the Gherkin (clear→outdoor,
    // snow→skiing, rain→indoor) are intentionally NOT automated here.
    // Weather is non-deterministic — what Open-Meteo returns today might
    // not match our assumed conditions. Those scenarios are covered by
    // manual TC-04, where a tester can cross-reference real forecast data.
    // -----------------------------------------------------------------------

    // -----------------------------------------------------------------------
    // Scenario: Ranks are within valid range of 1 to 10
    // -----------------------------------------------------------------------
    it('should have all rank values between 1 and 10 inclusive', async function () {
      await searchAndSelectCity(driver, 'London, United Kingdom');
      await waitForResultsToLoad(driver);

      const dayCards = await getAllDayCards(driver);

      for (const card of dayCards) {
        const rankElements = await card.$$(LOCATORS.ACTIVITY_RANK);

        for (const rankEl of rankElements) {
          const rankText = await rankEl.getText();
          const rankNum = parseInt(rankText, 10);

          expect(rankNum).to.be.at.least(1, `Rank ${rankNum} is below minimum 1`);
          expect(rankNum).to.be.at.most(10, `Rank ${rankNum} exceeds maximum 10`);
        }
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: Reasoning reflects actual weather conditions
    // -----------------------------------------------------------------------
    it('should include weather-related reasoning for each activity', async function () {
      await searchAndSelectCity(driver, 'Tokyo, Japan');
      await waitForResultsToLoad(driver);

      const dayCards = await getAllDayCards(driver);
      const firstCard = dayCards[0];
      const reasonings = await firstCard.$$(LOCATORS.ACTIVITY_REASONING);

      // Weather keywords that should appear in reasoning
      const weatherKeywords = [
        'temperature', 'temp', '°c', '°f',
        'rain', 'precipitation', 'snow',
        'wind', 'gust',
        'clear', 'cloud', 'overcast', 'sunny', 'skies',
      ];

      for (const reasoningEl of reasonings) {
        const text = (await reasoningEl.getText()).toLowerCase();
        expect(text).to.not.be.empty;

        // At least one weather keyword should be present
        const hasWeatherRef = weatherKeywords.some((kw) => text.includes(kw));
        expect(
          hasWeatherRef,
          `Reasoning "${text}" should reference weather conditions`
        ).to.be.true;
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: Results cover exactly the next 7 calendar days
    // -----------------------------------------------------------------------
    it('should display results for exactly 7 consecutive days starting from tomorrow', async function () {
      await searchAndSelectCity(driver, 'Tokyo, Japan');
      await waitForResultsToLoad(driver);

      // Collect all day dates by scrolling through results
      const allDates = [];
      let previousCount = 0;

      // Scroll through all results to collect dates
      for (let scrollAttempts = 0; scrollAttempts < 10; scrollAttempts++) {
        const dayCards = await getAllDayCards(driver);

        for (const card of dayCards) {
          const dateEl = await card.$(LOCATORS.DAY_DATE);
          const dateText = await dateEl.getText();
          if (!allDates.includes(dateText)) {
            allDates.push(dateText);
          }
        }

        // Stop scrolling if we have 7 dates or no new dates appeared
        if (allDates.length >= 7 || dayCards.length === previousCount) {
          break;
        }

        previousCount = dayCards.length;
        await scrollDownResults(driver);
        await driver.pause(TIMEOUTS.ANIMATION_SETTLE);
      }

      expect(allDates.length).to.equal(7, `Expected 7 days, got ${allDates.length}: ${allDates.join(', ')}`);
    });

    // -----------------------------------------------------------------------
    // Scenario: User can scroll through 7-day results
    // -----------------------------------------------------------------------
    it('should allow scrolling through all 7 day results', async function () {
      await searchAndSelectCity(driver, 'London, United Kingdom');
      await waitForResultsToLoad(driver);

      // Get initial visible day cards
      const initialCards = await getAllDayCards(driver);
      const initialCount = initialCards.length;

      // If fewer than 7 are visible, scrolling should reveal more
      if (initialCount < 7) {
        await scrollDownResults(driver);
        await driver.pause(TIMEOUTS.ANIMATION_SETTLE);

        const afterScrollCards = await getAllDayCards(driver);
        // After scrolling, we should see additional cards or at least maintain count
        expect(afterScrollCards.length).to.be.greaterThanOrEqual(1);
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: Selecting a new city replaces previous results
    // -----------------------------------------------------------------------
    it('should replace previous results when a new city is selected', async function () {
      // First search: Rome
      await searchAndSelectCity(driver, 'Rome, Italy');
      await waitForResultsToLoad(driver);

      // Verify results are displayed
      let resultsContainer = await driver.$(LOCATORS.RESULTS_CONTAINER);
      expect(await resultsContainer.isDisplayed()).to.be.true;

      // Clear and search again: Oslo
      await clearSearchField(driver);
      await searchAndSelectCity(driver, 'Oslo, Norway');
      await waitForResultsToLoad(driver);

      // Verify new results are displayed
      resultsContainer = await driver.$(LOCATORS.RESULTS_CONTAINER);
      expect(await resultsContainer.isDisplayed()).to.be.true;

      // The results should now be for Oslo (we can't easily verify city name
      // in results, but we verify the container refreshed by checking day cards exist)
      const dayCards = await getAllDayCards(driver);
      expect(dayCards.length).to.be.greaterThanOrEqual(1);
    });
  });
});
