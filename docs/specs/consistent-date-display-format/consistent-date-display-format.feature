Feature: Consistent DD.MM.YYYY date display
  Every displayed date uses DD.MM.YYYY, and date-times use DD.MM.YYYY HH:mm,
  produced by the shared formatters in src/util/date.ts.

  Scenario: Expected completion on the order Information tab (desktop)
    Given an order with plannedEndingDate "2025-08-10"
    And the viewer sees the read-only order overview
    When the user opens the "Informacije" tab
    Then the "Očekivan završetak" row shows "10.08.2025"

  Scenario: Expected completion on the order Information tab (mobile)
    Given a viewport narrower than the xxs breakpoint
    And an order with plannedEndingDate "2025-08-10"
    When the user opens the Information tab
    Then the expected-completion info row shows "10.08.2025"

  Scenario: Missing expected completion date
    Given an order whose plannedEndingDate is null
    When the user opens the Information tab
    Then the expected-completion value is blank
    And no "Invalid Date" text is shown

  Scenario: Attendance overview shows formatted date-times
    Given a closed attendance session checked in at "2025-08-10T08:05:00" and out at "2025-08-10T16:30:00"
    When an admin views the attendance overview
    Then the checked-in cell shows "10.08.2025 08:05"
    And the checked-out cell shows "10.08.2025 16:30"

  Scenario: Open attendance session has no checkout date
    Given an open attendance session
    When an admin views the attendance overview
    Then the checked-out cell shows "—"

  Scenario: Location created date in the edit dialog
    Given a location created at "2025-08-10T08:05:00"
    When an admin opens its edit dialog
    Then the created date shows "10.08.2025 08:05"

  Scenario: Public tracking page last-updated date has no trailing dot
    Given a tracked order with lastUpdatedDate "2025-08-10"
    When a visitor opens its tracking page
    Then "last updated" shows "10.08.2025"

  Scenario Outline: Existing date displays keep the standard format
    Given a record with date "2025-08-10T14:20:00"
    When it is displayed in "<place>"
    Then the text is "<expected>"
    Examples:
      | place                 | expected         |
      | order card footer     | 10.08.2025       |
      | change history        | 10.08.2025 14:20 |
      | order payments table  | 10.08.2025       |
      | payments report       | 10.08.2025       |
      | unpaid orders report  | 10.08.2025       |
      | users table           | 10.08.2025       |

  Scenario: Done order card without a done date
    Given an order with status DONE and no dateWhenMovedToDone
    When the order card renders
    Then the "moved to done" value is blank and not today's date

  Scenario: Invalid date input falls back gracefully
    Given formatDate is called with "not-a-date"
    Then it returns the provided fallback, or "" if none is given

  Scenario: Date-only strings do not shift across timezones
    Given the browser timezone is UTC-8 or UTC+13
    When formatDate is called with "2025-08-10"
    Then the result is "10.08.2025"

  Scenario: API payloads are unchanged
    When a user saves an order, creates an order or adds a payment
    Then planned and payment dates are still sent as "YYYY-MM-DD"
