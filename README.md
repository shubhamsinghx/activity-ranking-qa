# Activity Ranking API – QA Test Suite

## Overview

QA test suite for the **Activity Ranking API** feature — a mobile app where you type a city name, pick from autocomplete suggestions, and get a ranked list of activities for the next 7 days based on weather data from the [Open-Meteo API](https://open-meteo.com/).

### Supported Activities
- Skiing
- Surfing
- Outdoor Sightseeing
- Indoor Sightseeing

---

## Repository Structure

```
activity-ranking-qa/
├── README.md
├── features/
│   ├── autocomplete.feature          # BDD scenarios for autocomplete behaviour
│   ├── activity_ranking.feature      # BDD scenarios for 7-day activity ranking
│   └── edge_cases.feature            # BDD scenarios for error states & edge cases
├── tests/
│   ├── support/
│   │   ├── capabilities.js           # Appium desired capabilities (Android & iOS)
│   │   └── helpers.js                # Shared utilities, waits, and locator helpers
│   └── appium/
│       ├── autocomplete.test.js      # Automated tests – autocomplete
│       ├── activity_ranking.test.js  # Automated tests – ranking results
│       └── edge_cases.test.js        # Automated tests – edge cases
├── manual/
│   └── manual_test_script.md         # Step-by-step manual test script
└── package.json
```

---

## Tech Stack

| Component          | Choice                                  |
|--------------------|------------------------------------------|
| BDD Syntax         | Gherkin (Cucumber)                       |
| Automation Framework | Appium 2.x with WebDriverIO            |
| Language           | JavaScript (Node.js)                     |
| Test Runner        | Mocha                                    |
| Assertions         | Chai                                     |
| Platforms          | Android (UiAutomator2), iOS (XCUITest)   |

---

## Prerequisites

1. **Node.js** ≥ 18.x
2. **Appium 2.x** installed globally:
   ```bash
   npm install -g appium
   appium driver install uiautomator2
   appium driver install xcuitest
   ```
3. **Android SDK** configured with an emulator or real device
4. **Xcode** ≥ 15 with a configured iOS simulator (macOS only)
5. The Activity Ranking mobile app (`.apk` / `.ipa`) installed or available at the path specified in capabilities

## Setup

```bash
cd activity-ranking-qa
npm install
```

## Running Tests

```bash
# Start Appium server
appium --base-path /wd/hub

# Run Android tests
npm run test:android

# Run iOS tests
npm run test:ios
```

---

## Approach & Rationale

### BDD (Gherkin)
- Everything is written from the user's point of view on a real phone — what they tap, what they see, what they expect.
- I split the Android-specific stuff (back button, keyboard overlap) and iOS-specific stuff (Done button, tap-to-dismiss) into their own tagged scenarios so they're easy to run selectively.
- Edge cases like network failures, weird input, and API errors get their own feature file. Keeps the happy-path files clean.

### Automated Tests (Appium 2.x)
- Went with **Appium 2.x** because it lets me write one test suite that runs on both platforms — no duplicating logic across Espresso and XCUITest.
- Locator strategy is **accessibility IDs** first (`~selector`). They work on both Android and iOS, which saves a lot of hassle. I fall back to platform-specific selectors only where necessary (e.g., the iOS "Done" keyboard button).
- All waits are explicit (`waitUntil`, `waitForDisplayed`). No `sleep(3000)` hacks — those just make tests slow and flaky.

### Manual Test Script
- Designed for real devices, not emulators. Some things (keyboard behaviour, network toggling, Doze mode) just don't surface properly on simulators.
- Each test case has clear preconditions, numbered steps, and expected results. Edge cases get their own section at the end.
