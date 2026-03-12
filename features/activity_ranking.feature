@activity-ranking @mobile
Feature: 7-Day Activity Ranking Results
  As a mobile app user
  I want to see a ranked list of activities for the next 7 days after selecting a city
  So that I can plan my trip based on weather-appropriate activities

  Background:
    Given the app is installed and launched on a mobile device
    And the user is on the Activity Ranking home screen
    And the device has an active internet connection

  # --- Core Ranking Behaviour ---

  Scenario: Activity ranking results are displayed after city selection
    When the user searches for and selects "Zurich, Switzerland"
    Then a loading indicator should be displayed
    And the loading indicator should disappear once results are loaded
    And the activity ranking results should be displayed for 7 days
    And each day should show the date in a human-readable format

  Scenario: Each daily result contains all required fields
    When the user searches for and selects "Barcelona, Spain"
    And the activity ranking results are displayed
    Then each daily result should contain the following fields:
      | Field     | Description                         |
      | Date      | Calendar date (e.g., "Mon, 16 Mar") |
      | Activity  | Name of the activity                |
      | Rank      | Numeric value between 1 and 10      |
      | Reasoning | Weather-based explanation            |

  Scenario: All four supported activities are ranked each day
    When the user searches for and selects "Tokyo, Japan"
    And the activity ranking results are displayed
    Then each day should include rankings for exactly 4 activities:
      | Activity             |
      | Skiing               |
      | Surfing              |
      | Outdoor Sightseeing  |
      | Indoor Sightseeing   |

  Scenario: Ranks are within valid range of 1 to 10
    When the user searches for and selects "Denver, USA"
    And the activity ranking results are displayed
    Then every activity rank value should be between 1 and 10 inclusive

  Scenario: Reasoning reflects actual weather conditions
    When the user searches for and selects "Reykjavik, Iceland"
    And the activity ranking results are displayed
    Then each activity reasoning should reference weather data
    And the reasoning should mention at least one of: temperature, precipitation, wind, sky condition

  Scenario: Results cover exactly the next 7 calendar days
    When the user searches for and selects "Cape Town, South Africa"
    And the activity ranking results are displayed
    Then the results should start from tomorrow's date
    And the results should cover exactly 7 consecutive days

  # --- Weather-Activity Correlation ---

  Scenario: Clear warm weather favours Outdoor Sightseeing and Surfing
    Given the weather forecast for "Lisbon, Portugal" shows clear skies and 25°C
    When the user searches for and selects "Lisbon, Portugal"
    And the activity ranking results are displayed for a clear warm day
    Then "Outdoor Sightseeing" should have a rank of 7 or higher
    And "Surfing" should have a rank of 6 or higher
    And "Indoor Sightseeing" should have a relatively lower rank

  Scenario: Snowy cold weather favours Skiing
    Given the weather forecast for "Innsbruck, Austria" shows snow and -5°C
    When the user searches for and selects "Innsbruck, Austria"
    And the activity ranking results are displayed for a snowy cold day
    Then "Skiing" should have a rank of 8 or higher
    And "Surfing" should have a relatively lower rank

  Scenario: Rainy weather favours Indoor Sightseeing
    Given the weather forecast for "London, United Kingdom" shows rain and 10°C
    When the user searches for and selects "London, United Kingdom"
    And the activity ranking results are displayed for a rainy day
    Then "Indoor Sightseeing" should have a rank of 7 or higher
    And "Outdoor Sightseeing" should have a relatively lower rank

  # --- Data Source ---

  Scenario: Weather data is fetched from Open-Meteo API
    When the user searches for and selects "Berlin, Germany"
    Then the app should make an API call to the Open-Meteo forecast endpoint
    And the API response should contain 7 days of weather data
    And the activity ranking should be computed from this weather data

  # --- UI / Scrolling ---

  Scenario: User can scroll through 7-day results
    When the user searches for and selects "Mumbai, India"
    And the activity ranking results are displayed
    Then the user should be able to scroll vertically through all 7 days
    And all 7 days should be accessible via scrolling

  Scenario: Selecting a new city replaces previous results
    When the user searches for and selects "Rome, Italy"
    And the activity ranking results are displayed
    When the user taps the city search input field
    And the user clears the search input field
    And the user searches for and selects "Oslo, Norway"
    Then the activity ranking results should be updated for "Oslo, Norway"
    And no results from "Rome, Italy" should be visible
