@edge-cases @mobile
Feature: Edge Cases and Error Handling
  As a mobile app user
  I want the app to handle unexpected situations gracefully
  So that I have a reliable experience even under adverse conditions

  Background:
    Given the app is installed and launched on a mobile device
    And the user is on the Activity Ranking home screen

  # --- Network Errors ---

  Scenario: No internet connection while typing in autocomplete
    Given the device has no internet connection
    When the user taps the city search input field
    And the user types "London"
    Then the app should display a "No internet connection" error message
    And the autocomplete dropdown should not show any suggestions

  Scenario: Network lost after city selection but before results load
    Given the device has an active internet connection
    When the user searches for and selects "Paris, France"
    And the device loses internet connection before results are loaded
    Then the app should display a network error message
    And a "Retry" button should be visible
    When the device regains internet connection
    And the user taps the "Retry" button
    Then the activity ranking results should load successfully

  Scenario: Slow network causes timeout on autocomplete
    Given the device is on an extremely slow network connection
    When the user taps the city search input field
    And the user types "Tok"
    Then a loading spinner should appear in the autocomplete area
    And if the request times out, a "Request timed out" message should be displayed

  Scenario: Slow network causes timeout on ranking results
    Given the device is on an extremely slow network connection
    When the user searches for and selects "Berlin, Germany"
    Then a loading indicator should be displayed
    And if the request times out after a reasonable duration
    Then a timeout error message should be displayed
    And a "Retry" button should be visible

  # --- Input Edge Cases ---

  Scenario: Special characters in search input
    When the user taps the city search input field
    And the user types "São Paulo"
    Then the autocomplete dropdown should display suggestions for "São Paulo"
    And the app should handle accented characters correctly

  Scenario: Unicode and non-Latin characters
    When the user taps the city search input field
    And the user types "東京"
    Then the autocomplete dropdown should handle the input without crashing
    And suggestions should be displayed if available for the input

  Scenario: Very long city name input
    When the user taps the city search input field
    And the user types a string of 200 characters
    Then the input field should truncate or limit the input gracefully
    And the app should not crash or become unresponsive

  Scenario: SQL injection attempt in search input
    When the user taps the city search input field
    And the user types "'; DROP TABLE cities; --"
    Then the autocomplete dropdown should display "No results found"
    And the app should not crash or expose error details

  Scenario: HTML/Script injection attempt in search input
    When the user taps the city search input field
    And the user types "<script>alert('xss')</script>"
    Then the autocomplete dropdown should display "No results found"
    And no script should be executed
    And the app should not render any HTML from the input

  # --- API Edge Cases ---

  Scenario: Open-Meteo API returns incomplete weather data
    Given the Open-Meteo API returns weather data with missing fields for a city
    When the user searches for and selects that city
    Then the app should handle missing data gracefully
    And activities with insufficient data should show "Data unavailable" for reasoning
    And the remaining activities should still display valid rankings

  Scenario: Open-Meteo API returns a server error (5xx)
    Given the Open-Meteo API returns a 500 Internal Server Error
    When the user searches for and selects "Vienna, Austria"
    Then the app should display a user-friendly error message
    And a "Retry" button should be visible
    And the error message should not expose raw API error details

  # --- Device / Orientation ---

  Scenario: Screen rotation during results display
    When the user searches for and selects "Sydney, Australia"
    And the activity ranking results are displayed
    When the user rotates the device from portrait to landscape
    Then the activity ranking results should remain visible and correctly laid out
    And no data should be lost during rotation

  Scenario: App goes to background and returns during loading
    When the user searches for and selects "Nairobi, Kenya"
    And the loading indicator is displayed
    When the user sends the app to the background
    And the user returns to the app within 30 seconds
    Then the app should resume and display the ranking results
    And the app should not crash or show a blank screen

  Scenario: App goes to background and returns after extended period
    When the user searches for and selects "Lagos, Nigeria"
    And the activity ranking results are displayed
    When the user sends the app to the background for more than 5 minutes
    And the user returns to the app
    Then the app should either display cached results or prompt a refresh
    And the app should not crash

  # --- Accessibility ---

  Scenario: Screen reader can navigate autocomplete suggestions
    Given the device screen reader is enabled
    When the user taps the city search input field
    And the user types "New"
    Then each autocomplete suggestion should be announced by the screen reader
    And the user should be able to select a suggestion using accessibility gestures

  Scenario: Screen reader announces activity ranking results
    Given the device screen reader is enabled
    When the user searches for and selects "Rome, Italy"
    And the activity ranking results are displayed
    Then the screen reader should announce each day's date, activity, rank, and reasoning

  # --- Boundary Conditions ---

  Scenario: City with no meaningful weather variation across 7 days
    When the user searches for and selects "Singapore"
    And the activity ranking results are displayed
    Then all 7 days should still display valid rankings
    And rankings may be similar across days due to consistent weather

  Scenario: City near the International Date Line
    When the user searches for and selects "Auckland, New Zealand"
    And the activity ranking results are displayed
    Then the 7-day dates should be correct for the city's local timezone
    And no date should be duplicated or skipped
