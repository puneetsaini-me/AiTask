# Notes

Write here anything the task asks you to write: an explanation, a list, a review.
If the task asks for nothing written, leave this file as it is.

Root cause of bug is to use UTC time for payrool days.
Server returns the same UTC based week bucket to every viwer instead of the owner's timezone. This is the requirement to show payroll in terms of owner's timezone as per the README.

What chnaged
Timesheet days now use the employee’s timezone, including local week boundaries.
Added timezone regression tests and preserved one-argument dayOf calls by defaulting to UTC.
Tests: 10 passed; typecheck passed.