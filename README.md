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

## Data and Firebase

Forms write to Cloud Firestore in the Firebase project `it-kamianets`. The public web config is in `src/environments/environment.ts`. The security rules in `firestore.rules` protect the data:

- `messages` and `requests` (contact form and business requests: job, software or service) can be created by any visitor. Only the team reads them.
- `profiles` hold the public part of a worker profile. The contact is in `profiles/{id}/private/contact`, which only the team reads. The directory shows a profile when its owner chose `public` and a moderator set `status` to `approved`.
- `users/{uid}` keeps the role a signed-in person chose on `/profile/`: `worker` or `business`.
- A worker edits the profile kept at `profiles/{uid}`; a business edits `businesses/{uid}`, which only the owner and the team read. Every edit sets `status` back to `new` for review.
- The team is every user with a document in `moderators/{uid}`.

Every visitor gets an anonymous Firebase account on the first submit. It ties a profile to the browser, so `/hide-profile/` can hide it later. Anonymous sign-in must be turned on in the Firebase console (Authentication, Sign-in method).

`/sign-in/` signs in with Google (turn on the Google provider in the same place). A visitor who already sent a form keeps their anonymous id: it is linked to the Google account.

Catalogs live in `src/data/catalog/`: job types, service types, form options, grants and shop groups. The page generator and the browser code read the same files.

## Deploy

```powershell
npm.cmd test
npm.cmd run deploy
```

`deploy` builds the site and publishes it with the Firestore rules to Firebase Hosting. Old URLs of the previous site redirect to their new pages (`firebase.json`).
