# Assessment 11 local verification

| Check | Result |
| --- | --- |
| Frontend lint and typecheck | Passed |
| Frontend Jest | 11 suites, 23 tests passed |
| Frontend production build | Passed |
| Backend typecheck and build | Passed |
| Backend Jest | 3 suites, 13 tests passed |
| Backend database tests | 6 passed |
| Backend persistence tests | 2 passed |
| Migration checksum tests | 2 passed |
| Compose configuration | Passed |
| Workflow YAML parsing | Passed |

Local Python tests could not run because the existing virtual environments referenced an unavailable Python executable. Docker image builds could not run because the Docker engine was stopped. The GitHub Actions workflow includes both checks for execution on its runner.

The GitHub Actions run and provider deployment settings remain to be verified after the workflow is pushed.
