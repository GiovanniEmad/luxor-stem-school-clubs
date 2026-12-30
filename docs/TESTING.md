# Verification

Run `npm ci`, `npm test`, `npm run check` and `npm run build` from the repository root. The tests use disposable accounts and an in-memory PostgreSQL engine. They never require a production password.

| Test | Checks |
| --- | --- |
| tests/postgres.mjs | Bootstrap, password matching, allowed signup roles, missing or invalid subjects, duplicates, assignment scope, role revocation, publication, content checks, range requests, bookmarks, sample cleanup, password rotation and logout |
| tests/interface.mjs | Reader and Member selection, conditional required field, 12 clubs, search, resource filters, PDF and video controls, saved page and Arabic layout direction |
| tests/clients.mjs | Shared offline app content, 12 tiles, search, navigation target, Arabic toggle, arithmetic check and video data |

Before distributing a release, try both app builds on target hardware. Test the live browser handoff, the offline directory with airplane mode, video playback, back navigation and text scaling. Confirm the target domain opens for a student account. Verify that removing a leadership role denies the next publish request.

A production build and simulated UI checks do not establish that the real hosting account, school network, hardware, email delivery or deployment permissions work.

## Browser checks

The screenshots in this guide were captured in Chromium using the local production build and the sample post and club data. At 390, 430 and 1440 pixels wide, the home page fit the viewport, the account form offered two signup modes, selecting Member revealed the subject list, and the directory showed 12 clubs. To repeat the check, start the site, select **Sign up**, switch to **Member**, select **Biology Club**, dismiss the form and follow **Explore clubs**. Test the API separately against the target database.
