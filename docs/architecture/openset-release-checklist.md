# OpenSet migration: release gate

This checklist applies to approved releases. Before merge, review the scope and changes. Before production deployment:
- All unit, build, distribution audit and Chromium/WebKit browser tests must pass on the exact main commit. The main deployment workflow enforces this gate.
- Verify catalog build reports 982 exercise records, including all 887 Free Exercise DB records and 67 Plus guides. The count is records, not a claim of unique movements; possible overlapping entries are retained intentionally.
- Verify the user has exported the full backup from the current production app, including private workout packages. The new app does not import old workout prescriptions or training history automatically.
- Never commit the owner's backup, plans, body measurements, health, equipment, nutrition or calendar to this public repository.
- Review remaining implementation limits in public/spec/README.md. Fixed-round timed modes require explicit prescriptions; AMRAP is bounded and final-series only; programs import as runnable individual workouts, not automatic calendar schedules. AI-authored technique is unreviewed unless documented otherwise. Free Exercise DB images are not distributed.
- Deploy only with owner approval; retain previous production commit and original local data. Do not clear browser site data.
- After update, verify personal measurements, health, nutrition, equipment and calendar are preserved. Recreate private workouts using OpenSet JSON and import on device. Reconnect calendar events to the new local workout IDs as needed.
- Test one regular strength session, one timed session, offline reopen, and backup export/restore on the owner's actual device before relying on the app.

## Owner backup procedure (old production)
Open Více → Nastavení a zálohy and export the complete backup; keep it outside the browser, e.g. private Google Drive. Do not share the whole backup publicly. To recreate existing plans, supply the exported workout packages or the plan-only portions privately. The original plan packages remain in the old IndexedDB during migration; however, they are not accessible via the new training screens. The previous raw personal-data document is preserved separately.

## Release verification
`npm ci`, `npm test`, `npm run build`, `node build/auditDistribution.mjs`, `node build/auditSourceDependencies.mjs`, `npm run test:e2e`. Use the CI results for the exact release commit, not a prior passing commit. A successful CI run is not a substitute for testing the owner's actual device and personal backup.

## Single validated production artifact

- Pull request to main: review the changes and obtain owner approval before merging; no automatic duplicate QA. `Validate Fitko` remains available as an optional manually dispatched validation workflow, without deployment. A failed main validation may leave main ahead of production; correct or revert it before deploying.
- Push to main (including an approved merge), or manual dispatch explicitly on main: `Deploy Fitko to GitHub Pages` is the only production workflow. Its `build` job runs complete QA once on the exact release commit, then uploads the already tested `dist` as a Pages artifact. There is no separate duplicate validation workflow for main.
- The `deploy` job depends on the successful `build` job and uses its Pages artifact within the same workflow run. It does not check out code, reinstall dependencies or browsers, rebuild or retest. No production deployment on failed or cancelled validation or on other branches.
- A manual redeployment on main creates a fresh validated artifact. A retry of only the failed deployment job can reuse the successful artifact from the same run if it is still available.
- Concurrent runs on main retain newest-release cancellation behavior; other branch dispatches cannot share the production concurrency group. Previous workflow runs already started before the change retain their original definitions.
