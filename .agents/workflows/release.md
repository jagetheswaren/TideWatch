# Release workflow

Goal: Production-ready release candidate.

Steps:
1. `npm run build` — production build.
2. Run security checks (permissions, no committed secrets).
3. Verify asset loading + manifests.
4. Verify mobile responsiveness + /controller page.
5. Verify deployment configuration (.env.example, ports).
6. Create release notes from merged PRs.
7. Tag GitHub release (e.g. v0.1.0).
8. Maintain local Git backup.

Output: Production-ready release candidate.
