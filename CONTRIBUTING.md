# Contributing to the club portal

Start with [setup](docs/DEPLOY.md). Work against a development database and use fictitious student accounts. For a UI change, check an Android-sized window, a Windows-sized window and both languages.

1. Open a branch for the change. Keep membership decisions and role validation in the server API.
2. Run `npm ci`, `npm test`, `npm run check` and `npm run build`.
3. For app changes, follow [the client build guide](docs/CLIENTS.md) and record which devices or emulators were actually tested.
4. Open a pull request that explains the student-facing change and the checks you ran. Remove personal information from screenshots and logs.

For ordinary issues, include the device, app version, steps, expected result and actual result. Report an account or data exposure privately to the repository owner. Keep student names, passwords, session cookies, private keys and database URLs out of public issues.
