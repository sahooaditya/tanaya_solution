# Contributing to WorkSphere

## Start a change

1. Read the relevant assessment notes and open a GitHub issue describing the outcome and acceptance criteria.
2. Update your local `main` with `git switch main` and `git pull --ff-only origin main`.
3. Create a branch such as `git switch -c feature/project-filter` or `git switch -c fix/task-count`.
4. Keep commits focused. Use a short imperative message such as `Add project status filter`.
5. Run the relevant checks below, then push with `git push -u origin HEAD`.
6. Open a pull request against `main`, link the issue and fill in the PR template.

## Review and merge

The author explains the change, includes test results and adds screenshots for visible UI changes. A reviewer checks the acceptance criteria, behavior, tests and documentation. Resolve feedback with follow-up commits and request another review. Once approved, use **Squash and merge** for a focused history. Delete the merged branch when it is no longer needed.

## Local checks

From the repository root run the checks relevant to your change.

~~~powershell
npm test
npm run typecheck
npm run lint
npm --prefix backend test
npm --prefix backend run typecheck
~~~

For database changes, add a new migration and keep applied migrations unchanged. See [Assessment 03](docs/phase-03.md) for local database checks.

## Update a branch and resolve conflicts

Commit your work first. On your feature branch run `git fetch origin` followed by `git merge origin/main`. If Git reports a conflict, open the listed files, reconcile both changes and remove the conflict markers. Run the relevant checks, stage the resolved files with `git add <file>`, and finish with `git commit`. Use `git merge --abort` if you need to abandon the in-progress merge. Push the branch again after resolving it.

## Track work

Use the bug or feature issue template. Include reproduction steps or acceptance criteria and link the issue from the PR. Record the PR link and review outcome in the assessment evidence when available.
