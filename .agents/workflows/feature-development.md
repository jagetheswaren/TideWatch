# Feature development workflow

Goal: Ship one verified feature per branch.

Steps:
1. Studio Manager assigns one module to one agent; creates feature branch from `develop`.
2. Agent implements against shared types/interfaces in `packages/shared-types`.
3. Agent runs `npm run typecheck`, `npm run lint`, `npm test`.
4. Agent runs the app and verifies actual interaction (browser/manual).
5. Agent opens a pull request; requires automated tests before merging.
6. Studio Manager reviews, merges to `develop`; main always holds a verified build.

Rules:
- No two agents edit the same files simultaneously without explicit ownership.
- Preserve previous working implementations; never delete unverified work.
- On failure: preserve branch, QA inspection, backup agent continues.

Output: Working software, merged to develop, tested.
