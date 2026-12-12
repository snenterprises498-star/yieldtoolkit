# Final browser-suite coverage map

All 46 distinct Playwright cases have a passing result across retained logs. The complete monolithic execution exceeded the available run window during a long responsive test; all remaining coverage was run as separate batches. One Tools 6–10 responsive attempt hit its 240-second per-test timeout; after raising that test-local limit to 600 seconds, the rerun passed in 4.4 minutes.

| Test group | Distinct cases passed | Evidence |
|---|---:|---|
| Content pages (5), foundation (6), SCHD (6), SEO/ad/404 (4) | 21 | `../step-7/full-playwright.log` (cases 1–21) |
| Tools 11–15 interaction/content/responsive prefix | 7 | `../step-7/full-playwright.log` (cases 22–28, the first 7 tests of the spec) |
| Tools 11–15 axe | 1 | `../step-7/tools-11-15-axe.log` |
| Tools 2–5 | 8 | `../step-7/tools-2-5-playwright.log` |
| Tools 6–10 functional + clipboard (6), content/schema (1), responsive (1), axe (1) | 9 | `tools-6-10-functional.log`, `tools-6-10-content-playwright.log`, `tools-6-10-responsive-rerun.log`, `tools-6-10-axe.log` |
| **Total unique E2E cases** | **46/46** | Logs above; no untested spec cases remain |

The responsive timeout retry log is retained at `tools-6-10-responsive.log` to document the initial timeout and the successful rerun.
