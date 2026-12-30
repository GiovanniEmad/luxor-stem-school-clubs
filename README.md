# Luxor STEM School Clubs

[Open Luxor STEM School Clubs](https://luxor-stem-school-clubs.vercel.app) · [Club directory](https://luxor-stem-school-clubs.vercel.app/#clubs) · [Files and videos](https://luxor-stem-school-clubs.vercel.app/#resources)

[Download the apps](https://luxor-stem-school-clubs.vercel.app/#apps) · [Release history](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

A bilingual hub for students at Luxor STEM School, Egypt. Find a club, browse workshops, read a worksheet or watch a lesson. The web interface supports English and Arabic with right-to-left navigation.

[دليل الاستخدام بالعربي](docs/AR.md) · [Deployment](docs/DEPLOY.md) · [Roles and data](docs/PLATFORM.md) · [Android and Windows](docs/CLIENTS.md) · [Testing](docs/TESTING.md)

![Home page showing the club feed and search controls](docs/images/desktop.jpg)

## Android and Windows

| Platform | Download | Requirements |
| --- | --- | --- |
| Android | [LuxorSTEMClubs-Android.apk](https://luxor-stem-school-clubs.vercel.app/downloads/v2.0.0/LuxorSTEMClubs-Android.apk) | Android 8+ |
| Windows | [LuxorSTEMClubs-Windows.exe](https://luxor-stem-school-clubs.vercel.app/downloads/v2.0.0/LuxorSTEMClubs-Windows.exe) | Windows 10/11 x64 and WebView2 |

[GitHub Releases](https://github.com/GiovanniEmad/luxor-stem-school-clubs/releases) · [Check the downloads](docs/SHA256SUMS.txt) · [Installation and build guide](docs/CLIENTS.md)

<p align="center"><img src="public/android-app.webp" width="21%" alt="Android navigation and feed"> <img src="public/windows-app.webp" width="72%" alt="Windows navigation and feed"></p>

## Start here

Choose **Reader** to follow all clubs without joining one. Choose **Member** to register with one club. Both accounts can bookmark posts and browse all shared resources. Club leadership is assigned separately by the school president.

| Role | Scope | How access is granted |
| --- | --- | --- |
| President | Club directory, all posts, leadership assignments and account roster | Configured on the server |
| Vice President | Posts for all clubs | Assigned by the president |
| Head | Posts for one assigned club | Assigned by the president |
| Vice Head | Posts for one assigned club | Assigned by the president |
| Member | Read, watch and save resources with one club membership | Sign up and choose a subject |
| Reader | Read, watch and save resources without joining a club | Sign up without a subject |

## The 12 clubs

| Science and mathematics | Languages | Technology and projects |
| --- | --- | --- |
| Geology Club | Arabic Club | Computer Science Club |
| Biology Club | English Club | Capstone Club |
| Math Club | French Club | |
| Mechanics Clubs | German Club | |
| Physics Club | | |
| Chemistry Club | | |

## Run the website

Use Node.js 24, npm and a separate development PostgreSQL database. No cloud account is required to run the automated tests.

```bash
npm ci
npm test
npm run check
npm run build
```

For an interactive development site, copy `.env.example` to `.env.local` with **only** the database connection set. Remove the two empty password configuration lines before running the password initializer. Use the [deployment guide](docs/DEPLOY.md) for the setup sequence. Keep local secrets out of version control.

## What is included

- Next.js App Router with a responsive React interface, original artwork and local fonts.
- A server API that validates membership, enforces role scope and uses expiring sessions.
- A private PostgreSQL schema for Supabase with role assignments, posts, bookmarks and file storage.
- Search, per-club feeds, event dates in Egypt local time, downloadable documents and video playback.
- Android and Windows apps with in-app accounts, publishing, PDF reading and video playback, plus a bundled offline directory and lessons.

The starter posts and event dates are examples. The president can remove them without deleting the 12 official clubs. Account secrets, signing keys and live student data are excluded.
