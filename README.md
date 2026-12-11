# The Small Web - A Browser for One-Page Websites

A browser for a tiny, made-up web: one-page websites at `.zz` addresses, stored in MongoDB. Anyone can publish a page. You browse them with an address bar, links, Back and Forward, a per-person history and full-text search.

## Commands

### Prerequisites

- Node.js 24 and npm
- MongoDB: a local server at `mongodb://127.0.0.1:27017`, or a MongoDB Atlas connection string

### Setup

```bash
cd backend
npm ci
cp .env.example .env    # for Atlas, set MONGODB_URI in .env
npm run db:check
```

```bash
cd frontend
npm ci
```

### Seed

```bash
cd backend
npm run seed            # safe to run again
npm run seed:reset      # wipe and seed from scratch
```

### Run

```bash
cd backend
npm run start:dev       # http://localhost:4000/api
```

```bash
cd frontend
npm run dev             # http://localhost:3000
```

### Production Build

```bash
cd backend
npm run build
npm run start:prod
```

```bash
cd frontend
npm run build
npm start
```

### Tests

```bash
cd backend
npm test
npm run test:e2e        # uses the small_web_test database
npm run lint
```

```bash
cd frontend
npm test
npm run typecheck
npm run lint
```

### Environment Variables

`backend/.env`:

```bash
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017     # or your Atlas connection string
MONGODB_DB_NAME=small_web
CORS_ORIGINS=http://localhost:3000
```

`frontend/.env.local` (optional, only if the API is somewhere else):

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
```

## About the Project

### What is this?

- Type an address like `saltmarsh.zz`, or follow links from one site to another.
- Back and Forward behave like a real browser: each page comes back exactly as you left it, scroll position included, and going somewhere new after going back drops the pages ahead.
- A link to an address where nothing is published leads to a **Nowhere** page. Publish something there and every link to it starts working.
- Each person has their own trail and their own history. There is no sign-in: you pick who is browsing from a list.
- Search looks at what pages say, not just their titles.
- Pages are HTML written by strangers, so they are shown in a locked-down frame where their scripts can't run and they can't reach the rest of the app.

### Tech Stack

- **Next.js 16** (App Router, React 19) - the browser interface
- **NestJS 12** - REST API, with Zod validation
- **MongoDB** + **Mongoose 9** - people, sites and visits (a local server or MongoDB Atlas)
- **TanStack Query 5** - data fetching and the infinite history list
- **Tailwind CSS 4** - styling
- **sanitize-html** - cleans a page's HTML when it is published
- **Vitest**, **Testing Library**, **supertest** - unit, component and API tests

### Two histories, on purpose

- **The trail** (what Back and Forward walk) lives in the browser, one per person. Each step is a snapshot of the page plus its scroll position, so Back never fetches the page again. Going somewhere new after going back drops the steps ahead. The trail is kept in session storage, so a reload doesn't lose it.
- **The history** (everywhere a person has been) lives in MongoDB as visits: who, which address, whether a site was found there, how they got there (typed, link, back, forward, history, search, publish), the page they came from, and when. It is never cut short.

Back and Forward are recorded as visits too, because a visit is an arrival plus how you got there.

All navigation goes through one pure reducer, covered by unit tests: four pages deep and back again, forward pages lost, the same address replaced instead of stacked twice, and a slow response ignored once you have already moved on. Visits are sent through a queue, so the history is in the order things happened.

### Containing HTML I didn't write

Three layers, each one a line you can point at:

1. **Sandboxed frame** - `frontend/src/features/browser/frame/SiteFrame.tsx`: `sandbox="allow-scripts"` and nothing else. The page has no origin of its own: it can't read the app, cookies or storage, open windows, submit forms or navigate the browser, and it can't draw outside its box.
2. **The frame's own content security policy** - `frontend/src/features/browser/frame/build-srcdoc.ts`: only the app's small link-and-scroll script runs (it carries a new random nonce every time), and nothing is loaded from the network.
3. **Cleaned at publish** - `backend/src/modules/publish/html/sanitize-policy.ts`: an allowlist of tags and attributes. This is a second layer, not the wall: a page stored without cleaning is still contained by the first two.

The app's own pages send a fixed policy (`frontend/src/lib/security-headers.ts`) that blocks frames and plugins. It has no script rule on purpose: the site frames inherit it, and a script rule would block the app's own script inside them.

**What it costs authors:** they can write HTML, their own CSS, images embedded as `data:` URLs, and links to other `.zz` addresses. They can't use JavaScript, forms, embedded frames, video or audio, anything loaded from elsewhere, or links off the small web or to a spot within a page.

### Search

A MongoDB text index over the title (weighted highest), the address, and the page's plain text. The plain text is taken from the page when it is published, so HTML tags never match. Results show a short snippet with the matched words highlighted. Quoted phrases and `-excluded` words work.

Search results are a page in the trail: Back returns to the same results, in the same order, at the same scroll, without searching again.

### Data Model

- **people** - name and slug
- **sites** - unique address, cleaned HTML, title (from `<title>`, else the first `<h1>`, else the address), plain text for search, outgoing links, author, publish time
- **visits** - person, address, found, how they arrived, the page they came from, time; indexed by person and time for the history list

Links and visits refer to addresses as plain strings. That makes a broken link simply an address with no site yet, and publishing there repairs it. Sites can't be changed once published: publishing at an address that is taken is refused.

### Seed Data

`npm run seed` creates 5 people, 10 sites with real prose and links between them (some leading nowhere), and about an hour of browsing history. It always produces the same data and is safe to run twice. `npm run seed:reset` wipes everything and seeds again.
