# Manual Test Script – Activity Ranking API (Mobile)

**Application:** Activity Ranking – City-Based Weather Forecast  
**Version:** 1.0  
**Prepared by:** Shubham Singh  
**Date:** 2026-03-12  
**Platforms:** Android (13+), iOS (16+)

---

## General Preconditions (apply to all test cases)

1. The Activity Ranking app is installed on the test device (real device preferred over emulator/simulator).
2. The device has a stable Wi-Fi or cellular internet connection.
3. The device OS is updated to the minimum supported version (Android 13+ / iOS 16+).
4. The app is freshly launched (cold start) — not restored from background.
5. Location services permission is granted if prompted.
6. The device is in **portrait orientation** unless the test specifies otherwise.
7. The device language is set to **English**.

---

## TC-01: Autocomplete Suggestions Appear While Typing

**Objective:** Verify that autocomplete suggestions are displayed dynamically as the user types.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Launch the app and confirm the home screen loads. | Home screen is displayed with a city search input field visible. |
| 2 | Tap the city search input field. | The input field gains focus. The soft keyboard appears. |
| 3 | Type "Lon" (three characters). | An autocomplete dropdown appears below the input field. The dropdown contains suggestions including "London, United Kingdom". Each suggestion shows a city name and country. |
| 4 | Continue typing "don" (total: "London"). | The suggestions narrow down. "London, United Kingdom" should be the top or most prominent suggestion. |
| 5 | Delete all characters from the input field. | The autocomplete dropdown disappears. No suggestions are visible. |

**Notes:**
- On Android, verify the dropdown is not obscured by the soft keyboard.
- On iOS, verify the keyboard "Done" button is accessible.

---

## TC-02: Selecting an Autocomplete Suggestion

**Objective:** Verify that tapping a suggestion populates the input and triggers the 7-day ranking.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Tap the search input and type "Par". | Autocomplete dropdown displays suggestions including "Paris, France". |
| 2 | Tap on the "Paris, France" suggestion. | The input field now displays "Paris, France". The autocomplete dropdown disappears. The soft keyboard is dismissed (or remains — either is acceptable). |
| 3 | Observe the screen. | A loading indicator (spinner or progress bar) appears, indicating a network request is in progress. |
| 4 | Wait for results to load (max ~10 seconds on a stable connection). | The loading indicator disappears. A list of activity rankings is displayed below the search field. |

---

## TC-03: 7-Day Activity Ranking Results – Content Validation

**Objective:** Verify that ranking results contain all required fields for each of the 7 days.

**Preconditions:** A city has been selected and results are displayed (complete TC-02 first).

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Observe the results area. | Results are organized by day. Each day is clearly labelled with a date (e.g., "Fri, 13 Mar 2026"). |
| 2 | For the first visible day, count the activity entries. | Exactly **4 activities** are listed: Skiing, Surfing, Outdoor Sightseeing, Indoor Sightseeing. |
| 3 | For each activity, verify the following fields: | |
| 3a | – Activity Name | Displayed and matches one of the 4 supported activities. |
| 3b | – Rank | A numeric value between **1 and 10** inclusive. |
| 3c | – Reasoning | A non-empty string referencing weather conditions (e.g., "Clear skies & 22°C", "Rain expected, 12°C"). |
| 4 | Scroll down through all results. | Results cover exactly **7 consecutive days** starting from tomorrow's date. All 7 days are accessible via scrolling. |
| 5 | Verify date sequence. | Dates are in chronological order with no gaps or duplicates. |

---

## TC-04: Weather-Activity Correlation Sanity Check

**Objective:** Verify that activity rankings logically correlate with weather conditions.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Search for a city currently experiencing warm, clear weather (e.g., "Lisbon, Portugal" in summer or check forecast). | Results are displayed for 7 days. |
| 2 | On a day with clear skies and warm temperature, check "Outdoor Sightseeing" rank. | Rank should be relatively high (7–10). |
| 3 | On the same day, check "Indoor Sightseeing" rank. | Rank should be relatively lower than Outdoor Sightseeing. |
| 4 | Search for a cold/snowy location (e.g., "Innsbruck, Austria" in winter). | Results are displayed. |
| 5 | On a snowy day, check "Skiing" rank. | Rank should be high (8–10). |
| 6 | On the same snowy day, check "Surfing" rank. | Rank should be low (1–3). |
| 7 | Cross-reference the reasoning text with rank values. | Reasoning should explain *why* the rank is what it is (weather-based justification). |

---

## TC-05: Minimum Character Threshold

**Objective:** Verify that autocomplete does not trigger prematurely.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Tap the search input and type a single character "L". | No autocomplete dropdown appears. |
| 2 | Type a second character (total: "Lo"). | Autocomplete dropdown appears with suggestions. |
| 3 | Delete one character (back to "L"). | Autocomplete dropdown disappears. |

---

## TC-06: No Results for Unrecognised Input

**Objective:** Verify that the app handles unrecognised city names gracefully.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Type "xzqwk" in the search input. | A "No results found" message appears in the autocomplete area. No suggestion items are displayed. |
| 2 | Clear the input and type "!!@@##". | Same behaviour: "No results found" or equivalent empty state. |

---

## TC-07: Selecting a New City Replaces Previous Results

**Objective:** Verify that the app correctly refreshes results when the user searches for a second city.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Search for and select "Rome, Italy". Wait for results. | 7-day rankings for Rome are displayed. |
| 2 | Tap the search input field again. | Input field gains focus. Previous results may still be visible underneath. |
| 3 | Clear the input and type "Osl". Select "Oslo, Norway". | Loading indicator appears. |
| 4 | Wait for new results to load. | Results now show rankings for Oslo, Norway. **No residual data from Rome** should be visible. |

---

## TC-08: No Internet Connection

**Objective:** Verify the app handles offline state gracefully.

**Preconditions:** General preconditions met, then **disable Wi-Fi and cellular data** (enable Airplane Mode).

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | With Airplane Mode ON, tap search input and type "London". | An error message is displayed indicating no internet connection (e.g., "No internet connection" or "You are offline"). No autocomplete suggestions appear. |
| 2 | Disable Airplane Mode (restore internet). | |
| 3 | Type "London" again or tap Retry if available. | Autocomplete suggestions appear normally. |
| 4 | Select "London, United Kingdom". | Results load successfully. |

---

## TC-09: Network Loss During Results Loading

**Objective:** Verify behaviour when network drops mid-request.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Search for and select "Berlin, Germany". | Loading indicator appears. |
| 2 | **Immediately** enable Airplane Mode while loading. | Loading indicator may persist briefly, then an error message appears (e.g., "Network error" or "Unable to load results"). A **Retry** button is visible. |
| 3 | Restore internet and tap Retry. | The request is retried. Results load successfully. |

---

## TC-10: Screen Rotation

**Objective:** Verify that orientation change does not lose data.

**Preconditions:** Complete TC-02 so results are visible. Device rotation lock is OFF.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | With results displayed, rotate the device to **landscape**. | The layout adjusts to landscape orientation. All activity ranking data remains visible and intact. No blank screen or crash occurs. |
| 2 | Scroll through results in landscape mode. | All 7 days are still accessible. |
| 3 | Rotate back to **portrait**. | Layout returns to portrait. Data is fully preserved. |

---

## TC-11: App Background and Foreground

**Objective:** Verify that the app recovers from being backgrounded.

**Preconditions:** Complete TC-02 so results are visible.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Press the device Home button to send the app to background. | App is minimised. |
| 2 | Wait 10 seconds, then reopen the app from the task switcher. | The app resumes. Activity ranking results are still displayed (cached). No crash or blank screen. |
| 3 | Press Home again, wait **5+ minutes**, then reopen. | The app either displays the previously loaded results or shows a prompt to refresh. The app does not crash. |

---

## TC-12: Special Characters and Non-Latin Input

**Objective:** Verify input handling for non-standard characters.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Type "São Paulo" (with accented "ã"). | Autocomplete handles it correctly; suggestions include "São Paulo, Brazil" if available. No crash. |
| 2 | Clear input. Type "東京" (Japanese for Tokyo). | App does not crash. Suggestions appear if the API supports non-Latin input; otherwise, "No results found" is shown gracefully. |
| 3 | Clear input. Type "Москва" (Russian for Moscow). | Same as step 2 — graceful handling without crash. |

---

## TC-13: Security – Injection Attempts

**Objective:** Verify that malicious input does not compromise the app.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Type `'; DROP TABLE cities; --` in the search input. | "No results found" or equivalent. App does not crash, hang, or display error stack traces. |
| 2 | Clear input. Type `<script>alert('xss')</script>`. | "No results found" or equivalent. No script execution. No rendered HTML tags visible in the UI. |
| 3 | Clear input. Type `%00%0d%0aInjection`. | App handles it gracefully. No crash or unexpected behaviour. |

---

## TC-14: Autocomplete Performance

**Objective:** Verify that autocomplete response feels instantaneous to the user.

**Preconditions:** Device on a stable Wi-Fi connection. General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Tap search input and type "New" quickly. | Suggestions should appear within **~500ms** of the last keystroke. There should be no perceptible "lag" between typing and results appearing. |
| 2 | Rapidly type "San Francisco" without pausing between characters. | After typing completes, the final set of suggestions should correspond to "San Francisco". No stale suggestions from intermediate states (e.g., "San") should remain visible. No duplicate entries in the dropdown. |

---

## TC-15: Accessibility – Screen Reader

**Objective:** Verify the app is usable with a screen reader.

**Preconditions:** Enable **TalkBack** (Android) or **VoiceOver** (iOS). General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to the search input using the screen reader. | Screen reader announces the search field (e.g., "City search, text field"). |
| 2 | Type "New" using the on-screen keyboard. | Screen reader announces each character as typed. |
| 3 | When autocomplete suggestions appear, swipe to navigate through them. | Each suggestion is announced individually (e.g., "New York, USA, suggestion 1 of 5"). |
| 4 | Double-tap to select a suggestion. | Screen reader announces the selection and that results are loading. |
| 5 | When results load, navigate through them. | Screen reader announces each day's date, each activity name, its rank, and reasoning. |

---

## TC-16: Boundary – City Near International Date Line

**Objective:** Verify correct date handling for extreme timezone cities.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Search for and select "Auckland, New Zealand" (UTC+12/+13). | Results load successfully. |
| 2 | Verify the first date shown. | It should be **tomorrow's date** in Auckland's local timezone. |
| 3 | Verify all 7 dates. | 7 consecutive days. No date is duplicated. No date is skipped. |

---

## TC-17: Boundary – City With Consistent Weather

**Objective:** Verify the app handles locations with minimal weather variation.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Search for and select "Singapore". | Results load for 7 days. |
| 2 | Compare rankings across all 7 days. | Rankings may be very similar across days (Singapore has stable tropical weather). All 4 activities still have valid ranks (1–10) and reasoning for each day. The app does not show empty or error states just because weather doesn't vary. |

---

## TC-18: Long Input String

**Objective:** Verify the app handles excessively long input.

**Preconditions:** General preconditions met.

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Tap the search field and paste or type a 200-character string (e.g., "AAAA...A"). | The input is either accepted or truncated at a reasonable limit. The app does not crash, freeze, or become unresponsive. Autocomplete shows "No results found" or remains empty. |

---

## Summary of Edge Cases Covered

| Category | Test Cases |
|----------|-----------|
| Core Functionality | TC-01, TC-02, TC-03, TC-04 |
| Autocomplete Behaviour | TC-05, TC-06, TC-14 |
| Results Refresh | TC-07 |
| Network Errors | TC-08, TC-09 |
| Device State Changes | TC-10, TC-11 |
| Input Validation | TC-12, TC-13, TC-18 |
| Accessibility | TC-15 |
| Boundary / Timezone | TC-16, TC-17 |

---

## Android-Specific Observations to Note During Testing

- **Back button behaviour:** Pressing the hardware/gesture back button while autocomplete is open should dismiss the dropdown and keyboard — not navigate away from the screen.
- **Keyboard overlap:** The autocomplete dropdown must not be hidden behind the soft keyboard. The view should scroll or reposition to keep suggestions visible.
- **Doze mode:** If the device enters Doze mode during extended background (TC-11 step 3), verify the app recovers gracefully on resume.

## iOS-Specific Observations to Note During Testing

- **Done button:** Tapping "Done" on the iOS keyboard should dismiss the keyboard but retain the typed text and keep the autocomplete visible.
- **Tap-to-dismiss:** Tapping outside the search field should dismiss the keyboard. Verify autocomplete behaviour matches the app's intended UX (dismiss vs. persist).
- **Safe area insets:** On devices with a notch or Dynamic Island, verify the search input and autocomplete dropdown are not clipped or misaligned.
- **Low Power Mode:** Verify the app does not have degraded animation or delayed response when the device is in Low Power Mode.
