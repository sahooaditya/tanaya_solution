# Assessment 10 – Git and engineering collaboration

WorkSphere includes a [contribution guide](../CONTRIBUTING.md), a pull request template and issue templates for bugs and feature requests. The guide covers focused commits, feature branches, review, merging and conflict resolution.

## Demonstrate locally

From the repository root, with Node.js and Git installed, run

~~~powershell
node scripts/git-collaboration-demo.mjs
~~~

The exercise creates a separate temporary Git repository, makes changes on two branches, reproduces a merge conflict and resolves it. It verifies the merge commit and prints the history and temporary directory. The project repository remains unchanged. The practice directory is left in place for inspection.

See [the recorded run](phase-10-git-demo.txt) for the local result.

## Demonstrate a GitHub review

1. Open an issue using a template and create a feature branch from `main`.
2. Make a focused change, run the relevant checks and push the branch.
3. Open a PR against `main`, link the issue and complete the PR template.
4. Ask a teammate to review. Address feedback, then merge after approval.
5. Record the issue and PR links and the review outcome here when available.

## Evidence status

The isolated branch and merge exercise passed locally. A GitHub PR and independent reviewer approval have not been recorded yet.
