@autocomplete @mobile
Feature: City Autocomplete Suggestions
  As a mobile app user
  I want to see autocomplete suggestions as I type a city name
  So that I can quickly find and select my desired city

  Background:
    Given the app is installed and launched on a mobile device
    And the user is on the Activity Ranking home screen
    And the device has an active internet connection

  # --- Core Autocomplete Behaviour ---

  Scenario: Autocomplete suggestions appear dynamically as the user types
    When the user taps the city search input field
    And the user types "Lon"
    Then the autocomplete dropdown should be visible
    And the suggestions list should contain "London"
    And each suggestion should display a city name and country

  Scenario: Suggestions refine progressively with additional characters
    When the user taps the city search input field
    And the user types "Lo"
    Then the autocomplete dropdown should display multiple suggestions
    When the user continues typing "ndo"
    Then the suggestions list should narrow down
    And the top suggestion should be "London, United Kingdom"

  Scenario: Selecting a suggestion populates the input and triggers ranking
    When the user taps the city search input field
    And the user types "Par"
    And the autocomplete dropdown displays suggestions including "Paris, France"
    When the user taps on the suggestion "Paris, France"
    Then the city search input should display "Paris, France"
    And the autocomplete dropdown should be dismissed
    And the 7-day activity ranking request should be triggered

  Scenario: Suggestions disappear when the search input is cleared
    When the user taps the city search input field
    And the user types "Ber"
    And the autocomplete dropdown is visible with suggestions
    When the user clears the search input field
    Then the autocomplete dropdown should not be visible
    And no activity ranking results should be displayed

  Scenario: Minimum character threshold before suggestions appear
    When the user taps the city search input field
    And the user types "L"
    Then the autocomplete dropdown should not be visible
    When the user continues typing "o"
    Then the autocomplete dropdown should be visible with suggestions

  Scenario: No suggestions for gibberish input
    When the user taps the city search input field
    And the user types "xzqwk"
    Then the autocomplete dropdown should display a "No results found" message

  # --- Platform-Specific: Android ---

  @android
  Scenario: Android – Soft keyboard does not obscure autocomplete suggestions
    When the user taps the city search input field
    Then the Android soft keyboard should be visible
    And the autocomplete dropdown should remain fully visible above the keyboard
    When the user types "Tok"
    Then suggestions should be scrollable if they exceed visible area

  @android
  Scenario: Android – Back button dismisses autocomplete without leaving screen
    When the user taps the city search input field
    And the user types "Syd"
    And the autocomplete dropdown is visible with suggestions
    When the user presses the Android hardware back button
    Then the autocomplete dropdown should be dismissed
    And the soft keyboard should be dismissed
    And the user should remain on the Activity Ranking home screen

  # --- Platform-Specific: iOS ---

  @ios
  Scenario: iOS – Keyboard Done button dismisses keyboard and retains input
    When the user taps the city search input field
    And the user types "Dub"
    And the autocomplete dropdown is visible with suggestions
    When the user taps the "Done" button on the iOS keyboard
    Then the iOS keyboard should be dismissed
    And the search input should still contain "Dub"
    And the autocomplete dropdown should remain visible

  @ios
  Scenario: iOS – Tapping outside the input dismisses the keyboard
    When the user taps the city search input field
    And the user types "Mu"
    When the user taps outside the search input area
    Then the iOS keyboard should be dismissed
    And the autocomplete dropdown should be dismissed

  # --- Performance & UX ---

  Scenario: Autocomplete response time is within acceptable threshold
    When the user taps the city search input field
    And the user types "New"
    Then autocomplete suggestions should appear near-instantly (target under 500ms from last keystroke)

  Scenario: Rapid typing does not cause duplicate or stale suggestions
    When the user taps the city search input field
    And the user rapidly types "San Francisco"
    Then the autocomplete dropdown should display suggestions matching "San Francisco"
    And no duplicate suggestions should appear
    And previously displayed stale suggestions should not be visible
