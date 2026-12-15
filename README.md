# IT Kamianets

This Ukrainian site uses the public [IT Kamianets ngx-default starter](https://github.com/IT-Kamianets/ngx-default) and Angular 22. It keeps the organization’s current logo, portraits, typography, community pages, and portfolio. The header theme control saves the light or dark preference on each device.

Requires Node.js 24. Install and prerender from this directory.

```powershell
npm.cmd ci
npm.cmd run build
```

The public build is `dist/app/browser`. Source copy is in `content.mjs`, `archive.mjs`, and `intake-pages.mjs`. The build turns this copy into route templates, prerenders each page, and checks its share image and metadata. ImageGen share assets and the prompt set are in [assets/seo](assets/seo) and [SEO artwork](SEO-ARTWORK.md).

## Local preview

```powershell
npm.cmd start
```

Open http://localhost:4200/. Forms and the workers directory talk to the live Firebase project, so a test entry lands in the real database.

## Pages for people and businesses

- `/students/`: what a student or job seeker can do here, the team form (`?role=own-project` pre-checks "own project" and asks for the idea), how it works and why stay in town.
- `/businesses/`: find employees, create a job, order software or a service, projects by category.
- `/jobs/`: approved jobs with filters by job type group and format. "Цікавить ця робота" opens `/contact/` with the job in the message.
- `/projects/`: business categories, each empty for now (`noindex` until the first project is listed).
- `/profile/` (business role): "Мої вакансії" lists the business's jobs with their review state, and a job form adds or edits one.

## Data and Firebase

Forms write to Cloud Firestore in the Firebase project `it-kamianets`. The public web config is in `src/environments/environment.ts`. The security rules in `firestore.rules` protect the data:

- `messages` and `requests` (contact form and business requests: job, software or service) can be created by any visitor. Only the team reads them.
- `profiles` hold the public part of a worker profile. The contact is in `profiles/{id}/private/contact`, which only the team reads. The directory shows a profile when its owner chose `public` and a moderator set `status` to `approved`.
- `users/{uid}` keeps the role a signed-in person chose on `/profile/`: `worker` or `business`.
- A worker edits the profile kept at `profiles/{uid}`; a business edits `businesses/{uid}`, which only the owner and the team read. Every edit sets `status` back to `new` for review.
- `teamApplications` hold the team form on `/students/` (tester, developer, designer, content, own project). Any visitor can send one; only the team reads them.
- `jobs` hold the jobs a business posts on `/profile/`. Only a Google user with the business role and saved business details can create or edit one; the business name and category are copied from `businesses/{uid}`, and there is no contact in a job. Every save sets `status` to `new`. `/jobs/` lists only jobs a moderator set to `approved` (index: `status` plus `created`, in `firestore.indexes.json`).
- The team is every user with a document in `moderators/{uid}`.

Nothing a visitor writes shows on the site until the team approves it. Until the moderation screen exists, moderators set `status` to `approved` in the Firebase console.

Every visitor gets an anonymous Firebase account on the first submit. It ties a profile to the browser, so `/hide-profile/` can hide it later. Anonymous sign-in must be turned on in the Firebase console (Authentication, Sign-in method).

`/sign-in/` signs in with Google (turn on the Google provider in the same place). A visitor who already sent a form keeps their anonymous id: it is linked to the Google account.

Catalogs live in `src/data/catalog/`: job types, service types, form options (with the team roles), business categories (`business-categories.json`, used by the business form, the jobs board and `/projects/`), grants and shop groups. The page generator and the browser code read the same files.

## Deploy

GitHub Pages serves the site from the `gh-pages` branch with the `CNAME` itkamianets.com.
`.github/workflows/deploy.yml` tests and builds every push and pull request, and publishes `master`
to `gh-pages`. Old URLs of the previous site get small redirect pages (`tools/static-seo.mjs`), since
Pages has no server redirects.

Firestore (rules and indexes) is deployed by hand, after review:

```powershell
npm.cmd test
npm.cmd run deploy:firestore
```

## Team notifications

After an entry is saved, the browser sends a short notice to our API, `it.webart.work`
(`POST /api/telegram/contact`), which posts it to the team chat in Telegram. The notice has no contact
details, only a summary and the Firestore path. The site stays on the free Firebase plan, so there are
no Cloud Functions.
