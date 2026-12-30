User: review README.md, BUG_REPORT.md and timesheet.ts and timesheet.test.ts and other code that is involved in timesheet calculation.
Scope:
do not make any edits.
I want the roort cause analysis of bug mentined in BUG_REPORT.md and step by step implementation plan of fix. 
a test plan covering the cases mentoned in bug report.

Copilot: Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\README.md"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\BUG_REPORT.md"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\server\\timesheets.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\server\\timesheets.test.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\server\\weeks.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\shared\\types.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\server\\handlers.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\server\\store.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\web\\format.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\package.json"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\web\\TimesheetPage.tsx"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\web\\TimesheetPage.test.tsx"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\web\\api.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\test-server.ts"
}

Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\NOTES.md"
}

Search for `dayOf|weekRange|daysOf|timeZone|startedAt|formatTime`

## Root cause

The report’s “timesheet.ts” is `timesheets.ts`.

Timesheet calculation currently treats UTC calendar dates as payroll days:

1. `getTimesheet` uses `weekRange(week)` to select entries between Monday 00:00 UTC and the following Monday 00:00 UTC.
2. It groups those entries using `dayOf()`, which extracts the UTC date with `toISOString().slice(0, 10)`.
3. But the stated payroll rule in `README.md` is to use the employee’s local day, based on `User.timeZone` in `types.ts`.

For Sofia, 00:30 on Monday 16 November is 22:30 UTC on Sunday 15 November. The UTC week filter therefore excludes it from `2026-W47`; the UTC grouping puts it on Sunday. The Wednesday example, 00:15 in Sofia, is 22:15 UTC on Tuesday, so it remains in the selected UTC week but is grouped under Tuesday. Sydney’s morning starts can cross the UTC date boundary similarly.

The manager’s timezone is not the cause: the server returns the same UTC-based buckets to every viewer. It should use the timesheet owner’s timezone. The existing Wednesday test in `timesheets.test.ts` reproduces the issue: the current calculation groups its entry under Tuesday, contrary to the test’s Wednesday expectation.

## Step-by-step fix plan

1. **Use the owner’s timezone for calendar-day calculation.** Add or adapt a helper near the week/date utilities in `weeks.ts` to derive an instant’s `YYYY-MM-DD` date in a supplied IANA timezone. Use `Intl.DateTimeFormat` parts rather than the server’s local timezone.
2. **Select entries by their local start date.** In `getTimesheet`, calculate each entry’s start date in `owner.timeZone`. Keep it only if that date falls between the selected ISO week’s Monday and Sunday, inclusive. Comparing the date strings is suitable for these normalized `YYYY-MM-DD` dates. This avoids UTC week boundaries incorrectly excluding local Monday entries and avoids needing to convert local midnights to UTC across DST transitions.
3. **Group using the same local date.** Put each retained entry under the day matching that computed local date. Continue calculating daily and weekly minutes from those groups.
4. **Keep the week labels and authorization behavior unchanged.** `daysOf(week)` already generates Monday–Sunday date labels; the viewer’s timezone must not affect those labels or the owner’s payroll-day assignment.
5. **Review UI expectations separately.** `format.ts` formats entry times in the browser’s default timezone. That does not cause the reported bucket bug, but if entry times should also be shown in the employee’s timezone, it is a separate presentation change.

## Test plan

- **Existing regression:** Keep the Wednesday Sofia test. Assert the entry is on Wednesday 18 November, Tuesday is zero, and the week total is 90 minutes.
- **Monday/week-boundary report:** Add a 120-minute Sofia entry at `2026-11-15T22:30:00Z` (00:30 Monday in Sofia). For `2026-W47`, assert Monday 16 November has 120 minutes and the total is 120; for `2026-W46`, assert it is absent. This checks both day assignment and selection across the UTC week boundary.
- **Manager viewing Reni:** Request Reni’s week as Max, whose timezone is New York. Assert the Monday and Wednesday entries remain in Reni’s local-day buckets and totals. This confirms bucketing depends on the owner, not the viewer.
- **Sydney morning boundary:** Add a Monday-local start for a Sydney user whose UTC timestamp falls on Sunday. Assert it is included in that user’s Monday and selected week, not the prior week.
- **Existing behavior:** Retain the current Monday–Sunday day-list, aggregation, access-control, and invalid-week tests in `timesheets.test.ts`.
- **Optional UI integration check:** Using the real test server and page in `TimesheetPage.test.tsx`, verify the manager sees the entry under the corrected weekday section.

User: implement these changes except the UI expectaion changes and Ui integration test. run all the tests and share results 

Copilot: I can’t implement or run tests in this read-only mode. No files were changed, and I haven’t run the test suite. Please switch to a coding agent to apply the server-side timezone fix and regression tests, then run `npm test`.

User: try now

Copilot: I’ll implement the server-side timezone bucketing and focused regression tests, then run the full test suite. I’ll leave UI formatting and UI integration tests unchanged.

Ran terminal command: git status --short; Get-ChildItem -Name

Edit , , 

The server now derives each entry’s calendar date in the timesheet owner’s timezone, so local-week membership follows that date rather than UTC boundaries. I’ve added regression coverage for Sofia, Sydney, and a manager viewing Reni; I’m running the full tests and typecheck now.

Ran terminal command: npm test

Ran terminal command: npm run typecheck

Ran terminal command: git diff --check; git --no-pager diff -- src/server/weeks.ts src/server/timesheets.ts src/server/timesheets.test.ts; git status --short

Implemented the timezone fix and regression tests. Timesheet entries are now grouped by their **owner’s local calendar date**, so local Monday starts remain in Monday’s week even when their UTC timestamp falls on Sunday. Manager requests use the same owner-local dates.

Updated `timesheets.ts`, `weeks.ts`, and `timesheets.test.ts`. Added coverage for Sofia’s Monday/week boundary, Sydney’s UTC date boundary, and a manager viewing Reni. As requested, I did not change UI formatting or add UI integration tests.

**Validation**
- `npm test` — passed: 2 test files, 9 tests.
- `npm run typecheck` — passed.
- `git diff --check` — passed; Git reported line-ending conversion warnings for the edited files.

User: now the function dayOf expecting 2 arguments, if there are calls with ine parameter will fail. if someone expecting it with one parameter, no timezone information, the function should not fail or crash because of it.

Copilot: Read 
Completed with input: {
  "path": "C:\\Users\\punee\\Downloads\\21-timesheet-timezones\\AiTask\\src\\server\\weeks.ts"
}

Search for `dayOf\(`

I’ll make the timezone parameter optional by defaulting it to UTC, preserving `dayOf`’s previous one-argument behavior, and add a focused regression test for that call form.

Edit , 

Ran terminal command: npm test

Ran terminal command: npm run typecheck

Updated `weeks.ts`: `dayOf` now defaults to UTC when the timezone argument is omitted, preserving its previous one-argument behavior. Added a regression test in `weeks.test.ts`.

Validation: `npm test` passed (3 files, 10 tests); `npm run typecheck` passed.

User: share a summary of what you impelmented in code, keep it small

Copilot: - Timesheet days now use the employee’s timezone, including local week boundaries.
- Added timezone regression tests and preserved one-argument `dayOf` calls by defaulting to UTC.
- Tests: **10 passed**; typecheck passed.

Updated: `timesheets.ts`, `weeks.ts`, `timesheets.test.ts`, `weeks.test.ts`.