# Spec: show dates as DD.MM.YYYY everywhere

Status: Approved by Janko, 2026-12-06

## What changes on screen

| Place                                                                 | Now                        | After            |
| --------------------------------------------------------------------- | -------------------------- | ---------------- |
| Order details > Informacije > "Očekivan završetak" (the reported bug) | 2025-08-10                 | 10.08.2025       |
| Attendance overview, checked-in / checked-out columns                 | 2025-08-10 08:05           | 10.08.2025 08:05 |
| Locations page, edit dialog "created" date                            | 2025-08-10 08:05           | 10.08.2025 08:05 |
| Public tracking page, "last updated"                                  | 10.08.2025. (trailing dot) | 10.08.2025       |
| Done order card, "moved to done" when the date is missing             | today's date (bug)         | blank            |

Everything else already shows DD.MM.YYYY (order cards, change history, payments, payments report, unpaid orders, users table, all date pickers) and will look the same.

## How

- New shared util `src/util/date.ts`: `DATE_FORMAT = 'DD.MM.YYYY'`, `DATE_TIME_FORMAT = 'DD.MM.YYYY HH:mm'`, `formatDate(value, fallback = '')`, `formatDateTime(value, fallback = '')`. Empty or invalid input returns the fallback, never "Invalid Date".
- Every date display and date-picker `format` prop uses these instead of inline strings.
- Unchanged: dates sent to the API (YYYY-MM-DD), time-only HH:mm displays, durations. No new translation keys.

## Backend

No change. `plannedEndingDate` is a `LocalDate` serialized as ISO "2025-08-10" (Spring default); the frontend just displayed it raw. Keeping ISO on the wire also keeps `ApiContractTest` green. So: one PR, frontend only.

## Assumptions

1. No trailing dot (DD.MM.YYYY, not DD.MM.YYYY.).
2. The done-card "today's date" fix is included.
3. Two odd-but-working date parsing spots (OrderCard expiry check, OrderInfoForm default value) are left for a separate task.

## Gherkin

Scenarios cover: expected completion on desktop and mobile; missing date renders blank; attendance check-in/out date-times and open session "—"; tracking page without trailing dot; existing displays unchanged; done card without date; invalid input fallback; no timezone day-shift for date-only strings; API payloads still YYYY-MM-DD.
