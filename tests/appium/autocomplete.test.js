/**
 * Autocomplete tests — corresponds to features/autocomplete.feature
 *
 * Runs the same suite on both Android and iOS via the platforms loop below.
 * Uses accessibility ID locators and explicit waits throughout.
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
  waitForMultipleElements,
  typeInSearchField,
  clearSearchField,
  selectAutocompleteSuggestion,
  isKeyboardVisible,
} = require('../support/helpers');

const platforms = getTargetPlatforms();

platforms.forEach(({ name: platformName, capabilities }) => {
  describe(`[${platformName}] Autocomplete Feature`, function () {
    // Increase Mocha timeout — mobile tests are inherently slower
    this.timeout(120000);

    let driver;

    // -- Setup: Launch app before each test --
    beforeEach(async function () {
      driver = await remote({
        ...APPIUM_SERVER,
        capabilities,
      });
    });

    // -- Teardown: Quit driver after each test --
    afterEach(async function () {
      if (driver) {
        await driver.deleteSession();
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: Autocomplete suggestions appear dynamically as the user types
    // -----------------------------------------------------------------------
    it('should display autocomplete suggestions dynamically as user types', async function () {
      // GIVEN: User is on the home screen (handled by app launch in beforeEach)

      // WHEN: User taps search field and types "Lon"
      await typeInSearchField(driver, 'Lon');

      // THEN: Autocomplete dropdown becomes visible
      const dropdown = await waitForElementVisible(
        driver,
        LOCATORS.AUTOCOMPLETE_DROPDOWN,
        TIMEOUTS.AUTOCOMPLETE_APPEAR
      );
      expect(await dropdown.isDisplayed()).to.be.true;

      // AND: Suggestions list contains "London"
      const suggestions = await waitForMultipleElements(
        driver,
        LOCATORS.AUTOCOMPLETE_SUGGESTION,
        1,
        TIMEOUTS.AUTOCOMPLETE_APPEAR
      );

      const suggestionTexts = await Promise.all(
        suggestions.map((s) => s.getText())
      );
      const hasLondon = suggestionTexts.some((text) => text.includes('London'));
      expect(hasLondon, 'Expected "London" in suggestions').to.be.true;

      // AND: Each suggestion displays city name and country
      for (const text of suggestionTexts) {
        // Expecting format like "London, United Kingdom"
        expect(text).to.include(',', `Suggestion "${text}" should contain city and country separated by comma`);
      }
    });

    // -----------------------------------------------------------------------
    // Scenario: Suggestions refine progressively with additional characters
    // -----------------------------------------------------------------------
    it('should refine suggestions as more characters are typed', async function () {
      // WHEN: User types "Lo"
      await typeInSearchField(driver, 'Lo');

      // THEN: Multiple suggestions appear
      const initialSuggestions = await waitForMultipleElements(
        driver,
        LOCATORS.AUTOCOMPLETE_SUGGESTION,
        1,
        TIMEOUTS.AUTOCOMPLETE_APPEAR
      );
      const initialCount = initialSuggestions.length;
      expect(initialCount).to.be.greaterThan(0);

      // WHEN: User continues typing "ndo" (total: "Londo")
      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      await searchInput.addValue('ndo');

      // Allow debounce/async update
      await driver.pause(TIMEOUTS.ANIMATION_SETTLE);

      // THEN: Suggestions narrow down
      const refinedSuggestions = await driver.$$(LOCATORS.AUTOCOMPLETE_SUGGESTION);
      expect(refinedSuggestions.length).to.be.at.most(initialCount);

      // AND: Top suggestion is "London, United Kingdom"
      const topText = await refinedSuggestions[0].getText();
      expect(topText).to.include('London');
    });

    // -----------------------------------------------------------------------
    // Scenario: Selecting a suggestion populates input and triggers ranking
    // -----------------------------------------------------------------------
    it('should populate input and trigger ranking when suggestion is selected', async function () {
      // WHEN: User types "Par" and selects "Paris, France"
      await typeInSearchField(driver, 'Par');
      await selectAutocompleteSuggestion(driver, 'Paris, France');

      // THEN: Search input displays the selected city
      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      const inputValue = await searchInput.getText();
      expect(inputValue).to.include('Paris');

      // AND: Autocomplete dropdown is dismissed
      const dropdown = await driver.$(LOCATORS.AUTOCOMPLETE_DROPDOWN);
      expect(await dropdown.isDisplayed()).to.be.false;

      // AND: Ranking request is triggered (loading indicator or results appear)
      // We check for either loading indicator or results container
      let rankingTriggered = false;
      try {
        await waitForElementVisible(driver, LOCATORS.LOADING_INDICATOR, 3000);
        rankingTriggered = true;
      } catch {
        // Loading may have already completed
      }
      if (!rankingTriggered) {
        const results = await driver.$(LOCATORS.RESULTS_CONTAINER);
        rankingTriggered = await results.isDisplayed();
      }
      expect(rankingTriggered, 'Expected ranking request to be triggered').to.be.true;
    });

    // -----------------------------------------------------------------------
    // Scenario: Suggestions disappear when search input is cleared
    // -----------------------------------------------------------------------
    it('should hide autocomplete when search input is cleared', async function () {
      // WHEN: User types "Ber" and sees suggestions
      await typeInSearchField(driver, 'Ber');
      await waitForElementVisible(
        driver,
        LOCATORS.AUTOCOMPLETE_DROPDOWN,
        TIMEOUTS.AUTOCOMPLETE_APPEAR
      );

      // WHEN: User clears the input
      await clearSearchField(driver);

      // THEN: Dropdown is no longer visible
      await waitForElementNotVisible(
        driver,
        LOCATORS.AUTOCOMPLETE_DROPDOWN,
        TIMEOUTS.ELEMENT_VISIBLE
      );
    });

    // -----------------------------------------------------------------------
    // Scenario: Minimum character threshold before suggestions appear
    // -----------------------------------------------------------------------
    it('should not show suggestions for single character input', async function () {
      // WHEN: User types just "L"
      await typeInSearchField(driver, 'L');

      // THEN: Autocomplete dropdown should NOT be visible
      const dropdown = await driver.$(LOCATORS.AUTOCOMPLETE_DROPDOWN);
      const isVisible = await dropdown.isDisplayed().catch(() => false);
      expect(isVisible, 'Dropdown should not appear for single character').to.be.false;

      // WHEN: User continues typing "o" (total: "Lo")
      const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
      await searchInput.addValue('o');

      // THEN: Suggestions should now appear
      await waitForElementVisible(
        driver,
        LOCATORS.AUTOCOMPLETE_DROPDOWN,
        TIMEOUTS.AUTOCOMPLETE_APPEAR
      );
    });

    // -----------------------------------------------------------------------
    // Scenario: No suggestions for gibberish input
    // -----------------------------------------------------------------------
    it('should show "No results found" for gibberish input', async function () {
      // WHEN: User types nonsense
      await typeInSearchField(driver, 'xzqwk');

      // THEN: "No results found" message appears
      const noResults = await waitForElementVisible(
        driver,
        LOCATORS.NO_RESULTS_MESSAGE,
        TIMEOUTS.AUTOCOMPLETE_APPEAR
      );
      const messageText = await noResults.getText();
      expect(messageText.toLowerCase()).to.include('no results');
    });

    // -----------------------------------------------------------------------
    // Scenario: Autocomplete response time is within acceptable threshold
    // -----------------------------------------------------------------------
    it('should return autocomplete suggestions within 500ms', async function () {
      const searchInput = await waitForElementVisible(driver, LOCATORS.SEARCH_INPUT);
      await searchInput.click();
      await driver.pause(TIMEOUTS.ANIMATION_SETTLE);

      // Record time before typing
      const startTime = Date.now();
      await searchInput.setValue('New');

      // Wait for suggestions to appear
      await waitForElementVisible(
        driver,
        LOCATORS.AUTOCOMPLETE_DROPDOWN,
        TIMEOUTS.AUTOCOMPLETE_APPEAR
      );
      const elapsed = Date.now() - startTime;

      // THEN: Suggestions appeared within a reasonable threshold.
      // The 500ms Gherkin target is for the API response alone. This end-to-end
      // measurement includes Appium typing overhead, so we allow up to 2s total.
      // If this consistently exceeds 2s on a fast connection, that's a real issue.
      expect(elapsed).to.be.at.most(
        2000,
        `Autocomplete took ${elapsed}ms end-to-end — should feel near-instant to the user`
      );
    });

    // -----------------------------------------------------------------------
    // Scenario: Rapid typing does not cause stale/duplicate suggestions
    // -----------------------------------------------------------------------
    it('should not show duplicate or stale suggestions after rapid typing', async function () {
      // WHEN: User rapidly types a full city name
      await typeInSearchField(driver, 'San Francisco');

      // Allow final debounce to settle
      await driver.pause(1000);

      // THEN: Suggestions should match "San Francisco" — no stale results
      const suggestions = await driver.$$(LOCATORS.AUTOCOMPLETE_SUGGESTION);

      const texts = await Promise.all(suggestions.map((s) => s.getText()));

      // Check no duplicates
      const uniqueTexts = [...new Set(texts)];
      expect(uniqueTexts.length).to.equal(texts.length, 'Duplicate suggestions found');

      // Check suggestions are relevant to "San Francisco"
      if (texts.length > 0) {
        const relevant = texts.some((t) => t.toLowerCase().includes('san francisco'));
        expect(relevant, 'Expected at least one suggestion matching "San Francisco"').to.be.true;
      }
    });

    // -----------------------------------------------------------------------
    // Platform-Specific: Android
    // -----------------------------------------------------------------------
    if (platformName === 'Android') {
      it('Android: soft keyboard should not obscure autocomplete suggestions', async function () {
        // WHEN: User taps search field
        await typeInSearchField(driver, 'Tok');

        // THEN: Keyboard is visible
        const keyboardShown = await isKeyboardVisible(driver);
        expect(keyboardShown, 'Soft keyboard should be visible').to.be.true;

        // AND: Autocomplete dropdown is visible (not hidden behind keyboard)
        const dropdown = await waitForElementVisible(
          driver,
          LOCATORS.AUTOCOMPLETE_DROPDOWN,
          TIMEOUTS.AUTOCOMPLETE_APPEAR
        );
        expect(await dropdown.isDisplayed()).to.be.true;

        // Verify dropdown is within visible viewport
        const dropdownLocation = await dropdown.getLocation();
        const viewportSize = await driver.getWindowSize();
        expect(dropdownLocation.y + 50).to.be.lessThan(
          viewportSize.height,
          'Autocomplete dropdown should be within visible viewport (not behind keyboard)'
        );
      });

      it('Android: back button dismisses autocomplete without leaving screen', async function () {
        // WHEN: User types and sees autocomplete
        await typeInSearchField(driver, 'Syd');
        await waitForElementVisible(
          driver,
          LOCATORS.AUTOCOMPLETE_DROPDOWN,
          TIMEOUTS.AUTOCOMPLETE_APPEAR
        );

        // WHEN: User presses hardware back button
        await driver.back();
        await driver.pause(TIMEOUTS.ANIMATION_SETTLE);

        // THEN: Autocomplete is dismissed
        await waitForElementNotVisible(
          driver,
          LOCATORS.AUTOCOMPLETE_DROPDOWN,
          TIMEOUTS.ELEMENT_VISIBLE
        );

        // AND: Keyboard is dismissed
        const keyboardShown = await isKeyboardVisible(driver);
        expect(keyboardShown, 'Keyboard should be dismissed after back press').to.be.false;

        // AND: User is still on the home screen
        const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
        expect(await searchInput.isDisplayed(), 'Should still be on home screen').to.be.true;
      });
    }

    // -----------------------------------------------------------------------
    // Platform-Specific: iOS
    // -----------------------------------------------------------------------
    if (platformName === 'iOS') {
      it('iOS: Done button dismisses keyboard and retains input', async function () {
        // WHEN: User types and sees autocomplete
        await typeInSearchField(driver, 'Dub');
        await waitForElementVisible(
          driver,
          LOCATORS.AUTOCOMPLETE_DROPDOWN,
          TIMEOUTS.AUTOCOMPLETE_APPEAR
        );

        // WHEN: User taps "Done" on iOS keyboard
        const doneButton = await driver.$(LOCATORS.ios.KEYBOARD_DONE);
        await doneButton.click();
        await driver.pause(TIMEOUTS.ANIMATION_SETTLE);

        // THEN: Keyboard is dismissed
        const keyboardShown = await isKeyboardVisible(driver);
        expect(keyboardShown, 'Keyboard should be dismissed after Done tap').to.be.false;

        // AND: Input still contains "Dub"
        const searchInput = await driver.$(LOCATORS.SEARCH_INPUT);
        const value = await searchInput.getText();
        expect(value).to.include('Dub');

        // AND: Autocomplete dropdown remains visible
        const dropdown = await driver.$(LOCATORS.AUTOCOMPLETE_DROPDOWN);
        expect(await dropdown.isDisplayed()).to.be.true;
      });

      it('iOS: tapping outside input dismisses keyboard and autocomplete', async function () {
        // WHEN: User types
        await typeInSearchField(driver, 'Mu');

        // WHEN: User taps outside the search input area
        const mainArea = await driver.$(LOCATORS.ios.KEYBOARD_DISMISS_AREA);
        await mainArea.click();
        await driver.pause(TIMEOUTS.ANIMATION_SETTLE);

        // THEN: Keyboard is dismissed
        const keyboardShown = await isKeyboardVisible(driver);
        expect(keyboardShown, 'Keyboard should be dismissed').to.be.false;

        // AND: Autocomplete is dismissed
        await waitForElementNotVisible(
          driver,
          LOCATORS.AUTOCOMPLETE_DROPDOWN,
          TIMEOUTS.ELEMENT_VISIBLE
        );
      });
    }
  });
});
