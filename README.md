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
$env:ITK_PREVIEW='1'
node server.mjs
```

Open http://127.0.0.1:4379/. Preview responses save data in `.data/preview.sqlite` and skip Telegram. The directory starts empty.

## Real delivery

```powershell
Remove-Item Env:ITK_PREVIEW -ErrorAction SilentlyContinue
node server.mjs
```

The server serves the prerendered Angular site and handles the contact, business and student forms. It uses the existing IT Kamianets company route, `itkamianets`, with `POST https://it.webart.work/api/telegram/contact`. Real submissions go to that configured Telegram channel. The app stores requests in `.data/intake.sqlite`, outside the public directory. Use `ITK_DATA_FILE` to place that file on persistent storage and `PORT` to change the port. Keep the intake API on the same HTTPS origin as the public site.

Student contacts are available to the organization and absent from directory responses. Public profiles require consent and can be hidden using their private removal link. Keep that link after submitting. Businesses request an introduction from the profile card. The coordinator receives the selected profile ID and business request.

A delivery failure keeps the submission in the database and allows retry with the existing form. The submission number appears in the Telegram message so the team can recognize repeated delivery attempts. The public pages can be read on static hosting without JavaScript. Form submission and directory search use the Node API.
