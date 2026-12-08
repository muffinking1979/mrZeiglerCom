# Mr. Zeigler — Teacher Profile

Vite + React single-page app (React Router). Each page has its own route: `/`, `/about`,
`/calendar`, `/blog`, and `/contact`. Unknown paths show a 404 page.

To add a page: create a component in `src/pages/`, add a `<Route>` in `src/App.jsx`, and add an
entry to `NAV` there if it belongs in the menu.

## OST resources

`/ost` lists the Ohio State Tests subjects; each subject's resources are listed in
`src/ost/subjects.js` (links to pages here, outside links, or files in `public/`).

The **released-items viewer** (`/ost/geometry/released-items`) is ported from the separate
`Geo-OST-web-app` project, which still builds the data (it renders the question images from
Ohio's PDFs). After regenerating data there, copy it into this site with:

```bash
npm run sync:geometry
```

That copies `items.json` to `src/ost/data/geometry.json` and the images to
`public/released-items/geometry/`.

The Algebra I viewer (`/ost/algebra/released-items`) works the same way. Its data is built
by `D:\forSchool\AlgebraOSTWebApp` straight from Ohio's scoring-guide PDFs (standards, answer
keys and page ranges are all read from the PDFs; see that project's README). Copy it in with:

```bash
npm run sync:algebra
```

```bash
npm install
npm run dev
```

## Tools

`/tools` shows a grid of buttons, one per entry in `src/tools/tools.js`; each tool has its own
page at `/tools/<slug>` (add its `<Route>` in `src/App.jsx`).

The **Coordinate Rule Transformation Explorer** (`/tools/transformation-maker`) is copied from the separate
`transformationMaker` project. After changing it there, copy it in again with:

```bash
npm run sync:transformation-maker
```

That replaces `src/tools/transformation-maker/` (test files are skipped). Its colors are matched
to the site theme by overrides at the bottom of `src/index.css`, so the copied files stay unedited.

The **Transformation Challenge** (`/tools/transformation-challenge`) is copied the same way from
the separate `transformationMaker2` project:

```bash
npm run sync:transformation-challenge
```

That replaces `src/tools/transformation-challenge/`; its theme overrides are also in `src/index.css`.

The **Reflection / Rotation Explorer** (`/tools/transformation-explorer`) is copied from the separate
`ReflectionRotationInvestigation` project:

```bash
npm run sync:transformation-explorer
```

That replaces `src/tools/transformation-explorer/`; its theme overrides are also in `src/index.css`.

The **Dilation Explorer** (`/tools/dilation-explorer`) is copied from the separate
`DilationExplorer` project:

```bash
npm run sync:dilation-explorer
```

That replaces `src/tools/dilation-explorer/`; its theme overrides are also in `src/index.css`.

The **Rotation / Reflection Challenge** (`/tools/rotation-reflection-challenge`) is copied from the
separate `RotationReflectionChallenge` project:

```bash
npm run sync:rotation-reflection-challenge
```

That replaces `src/tools/rotation-reflection-challenge/`; its theme overrides are also in `src/index.css`.

The **Dilation Challenge** (`/tools/dilation-challenge`) is copied from the separate
`dilationChallenge` project:

```bash
npm run sync:dilation-challenge
```

That replaces `src/tools/dilation-challenge/`; its theme overrides are also in `src/index.css`.

## Editing
- **All text content:** `src/data.js` (about, courses, blog posts, past classes, projects, testimonials, office hours).
- **Images:** placeholders live in `public/images/`. Drop in your own file (jpg/png/webp) and update the path in `src/data.js`.
- **Styles / colors:** `src/index.css` — theme colors are CSS variables at the top (dark + light).

## Calendar admin

Each class calendar has a **🔒 Admin** link (above the calendar) where you can enter a password
to add events, delete events, and select multiple days to shift forward or backward by any
number of days ("Shift Many"). Events save automatically a moment after each change.

- **`npm run dev`** uses a built-in mock of `api.php` (password `dev`, data stored in `dev-data/`),
  so no PHP server is needed locally.
- **Deploying** (e.g. to Hostinger or any PHP host):
  1. `npm run build`, then upload everything inside `dist/` (including the hidden `.htaccess`,
     which also handles the `/calendar` route — see below).
  2. In that same folder, copy `config.sample.php` to `config.php` and set your own admin password.
  3. Reload the site, click **Admin**, and log in.
- Calendar data lives in `data/<class-slug>.json` on the server. Re-uploading `dist/` never
  overwrites `data/` or `config.php`.
