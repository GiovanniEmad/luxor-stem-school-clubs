# Platform and data model

## Architecture

React renders a bilingual feed from the same-origin Next.js route at `/api`. The route creates an expiring session, checks the account’s assigned roles on each operation and uses bound parameters for PostgreSQL queries. Only the server opens database connections.

| Table in school | Purpose |
| --- | --- |
| clubs | Official directory, descriptions and icon indices |
| members | Private account profile, password verifier and optional club membership |
| roles | Leadership assignments. One global vice president, one head per club and multiple vice heads |
| sessions | Hashes of expiring session tokens |
| limits | Time-bounded counters for login attempts |
| posts | Categories, author reference, event details, links and media metadata |
| media | JPEG covers, documents and video bytes |
| bookmarks | Private saved post associations |
| setup | One-time bootstrap marker |

## Access boundary

The site checks credentials on the server. The password verifier uses PBKDF2-HMAC-SHA256 over a peppered input with a per-account salt. A random session token is stored in an HTTP-only cookie with SameSite protection and the Secure flag on HTTPS. The API checks request origin, rejects cross-site mutations and rotates sessions on password changes.

Signing up creates a base profile. A Reader has no membership. A Member must choose an existing subject. Neither can publish. The presentation of an administrative role is controlled by the server response. Only the president can inspect the full roster, edit clubs or grant and revoke leadership. A club lead must be authorized for both the previous club and the new one to move a post. Revocations are checked on the next request.

Resource links and posts are readable by any visitor admitted to the site. They are not a private document vault. Do not upload confidential student data. Uploaded content is limited to a cover and one resource per post. Accepted document formats are PDF, DOCX, PPTX and XLSX. MP4 and WebM are played with native browser controls. Media endpoints support byte ranges.

## Operations

| Request | Use |
| --- | --- |
| GET /api | Public directory and posts plus the current user's protected information |
| GET /api?image=… | Cover image |
| GET /api?resource=… | Published file or video |
| POST /api | Multipart form with the X-Club-Action header set to 1 |

The permitted action names are signup, signin, logout, password, save, assign, remove, club, deleteClub, post, deletePost and removeSamples. Do not expose database connection strings or server secrets to the web or the companion clients.
