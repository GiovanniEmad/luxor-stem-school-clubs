# Deploy with Supabase and Vercel

The GitHub project runs as a Next.js application. The hosted preview and a Vercel deployment have separate databases, sessions and password settings. A deployment never copies student accounts from a preview.

## Database and first login

1. Use a Supabase project you control. In the SQL editor, apply [the schema](../supabase/migrations/202612300001_clubs.sql) once if the nine tables in the private `school` schema are absent. A fresh database starts with the 12 clubs on the first configured API request. Do not run destructive reset commands on a live project.
2. From the project’s **Connect** panel use a pooled PostgreSQL connection string suitable for serverless functions. Configure it as `DATABASE_URL` or use a connected integration that supplies `POSTGRES_URL`. Use the database owner or a dedicated trusted backend role with appropriate private schema access. The API never uses a browser Supabase key. The driver validates TLS certificates.
3. Run `npm ci` and `npm run init:admin` from a private terminal, without an existing password configuration in `.env.local`. Choose a unique password. The script writes a random pepper and the initial verifier to the ignored local file. It does not set the database URL.
4. For local development, add the development database connection to the same private file. With the connection exported into the environment, `npm run db:apply` applies the schema. Start with `npm run dev`.
5. The school president signs in with the school’s preconfigured identifier. Change the password through **My account**. Never print the verifier, put login credentials in a commit, or include the password in a URL.

## Production

1. In [Vercel](https://vercel.com/new), import the GitHub repository. Use the root directory, the Next.js framework and Node 24.
2. Configure server-only variables in the production environment. Set the pooled `DATABASE_URL` or link a matching `POSTGRES_URL`. Set `PASSWORD_PEPPER` and `PRESIDENT_INITIAL_HASH` from the private initialization step. Keep the same pepper across production deployments. Changing it would invalidate existing password checks. Use a separate database and secrets for previews.
3. Deploy the main branch. Check the homepage, both signup modes and leadership access. Ensure requests to `/api` succeed. A 503 configuration response means a required variable is missing. A password change on the site overrides the initial verifier in an initialized database.
4. Review the sample content, choose the intended audience with the school and confirm email ownership independently before assigning privileged roles. New accounts do not send verification or recovery emails.
5. Set `CLUB_URL` to the verified HTTPS origin when building the companion apps. Rebuild after changing domains.

## Maintenance

For Supabase poolers and direct database hosts, [the server adapter](../lib/db.ts) loads the public [Supabase root certificate](https://supabase.com/docs/guides/platform/ssl-enforcement) alongside Node’s trusted roots. It preserves certificate and hostname checks when the marketplace URL contains an sslmode parameter. Renew the bundled CA before 26 April 2031 or on provider rotation.

Keep backups of the database and private configuration separately. The app uses the server API only. There are no anonymous or authenticated Supabase Data API policies on the private school tables. Binary content is stored as bounded PostgreSQL byte arrays. The 4 MB combined limit is enforced in the editor. Use a trusted external link for larger materials.

[Supabase connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Vercel Next.js guide](https://vercel.com/docs/frameworks/full-stack/nextjs)
