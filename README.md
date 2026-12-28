# Car Rentals

One website to get a car in three ways:

- **Cab:** a ride from A to B with our driver
- **Hourly:** a car and driver for a few hours or days
- **Self-drive:** pick a car at a centre and drive it yourself

> The frontend runs on sample data. There are no real bookings or payments, and the backend isn't connected yet.

## Apps

Three Next.js apps that work as one website: the customer app forwards `/providers` and `/admin`. Always open them through the customer app.

| App | Users | Address |
|---|---|---|
| `applications/web-customers` | Customers | http://localhost:3001 |
| `applications/web-providers` | Partners and drivers | http://localhost:3001/providers |
| `applications/web-admin` | Admins and centre staff | http://localhost:3001/admin |

## Packages

| Package | What it holds |
|---|---|
| [`packages/ui-package`](packages/ui-package/README.md) | Theme and shared components |
| `packages/contracts` | Shapes of all API data, written with Zod |
| `packages/core` | Business steps and gateway interfaces, without React |
| `packages/mock-backend` | Sample data and a pretend backend, saved in your browser |
| `packages/web-kit` | Hooks, views and test helpers that all apps share |
| `packages/demo-panel` | "Demo controls" at the end of every page, below the footer |

Data always takes the same way, so each part can change without the others. ESLint checks this.

```text
Page → Container → Hook → Service → Gateway → Mock backend (later: real backend)
              ↘ View
```

- **Views** only show what they get. **Hooks** hold the state of a screen. **Services** do the business steps, without React.
- Each app picks its data source in `lib/gateways.ts`. Replacing the mock with a real backend happens there.
- The tests in `packages/mock-backend/src/*-contract.ts` describe what a real backend has to do.

## Run it

You need Node.js 24, [pnpm](https://pnpm.io) 10 and [Task](https://taskfile.dev).

```bash
task install
cp .env.example applications/web-customers/.env.local
task dev
```

Open http://localhost:3001. Changes to an app or to the shared package show up without a restart.

**Sample login:** there is one login for every role, at `/login`. To try a sample person, choose one
in the demo controls, or type their email with the password `Demo@1234`. The code page shows the code to use. Never
type a real password.

**Demo users**, under "Use the site as" in the demo controls:

| User | Shows |
|---|---|
| Customer: Priya Sharma | Bookings in many states, payments, messages |
| Partner: Asha Verma | Cars, drivers, bookings and earnings |
| Driver: Arjun Das | Trip requests and trips |
| Admin: Maya Pinto | Checks, people, prices and history |
| Centre staff: Rahul Sen | Handover and return of self-drive cars |

**Demo controls** let you switch user, make payments fail, move a booking forward and reset the
sample data. Hide them with `DEMO=false task dev`.

**Street maps** come from [OpenFreeMap](https://openfreemap.org), free and without a key. Visitors' browsers load
them directly from there. `MAP=false task dev` shows simple drawings instead.

**Your own street map**, without OpenFreeMap (needs Docker):

```bash
task map:build      # once: downloads about 2 GB, makes the map of Delhi NCR and starts the storage
MAP=local task dev  # the map now comes from your computer
```

The storage works like S3. Later, `task map:up` starts it again and `task map:update` gets newer map data.
Outside Delhi NCR this map is empty. To delete it and its downloads, run `docker compose -f compose.map.yaml down -v`.

**Your photos** go in `applications/web-customers/public/images`. Until a photo is there, a drawing is shown. After adding one,
reload the page, or build again for production. Use only photos you may use.

| File | Shows | Size |
|---|---|---|
| `hero.jpg` | People with a car | 1600 × 1400 |
| `service-cab.jpg` | A passenger and a cab | 1200 × 600 |
| `service-hourly.jpg` | A driver with a customer | 1200 × 600 |
| `service-self-drive.jpg` | A person driving | 1200 × 600 |
| `partner.jpg` | A car owner with a car | 1400 × 1000 |

If a photo shows something else, change its text for screen readers in `applications/web-customers/lib/photos.ts`.

To use Docker instead, run `task docker:up`.

## Check your work

```bash
task lint
task typecheck
task test
task build
task test:e2e
```

`task test:e2e` builds all apps and tests them in real browsers. The first run downloads the browsers.
`task test:e2e APP=web-admin` tests one app. The tests use the ports 3101, 3105 and 3111.

| Where | What is tested |
|---|---|
| Chromium, desktop and phone | All trips, from the search to the receipt |
| Safari's engine, phone | The main trips |
| Almost every page, light and dark | Names for screen readers, headings, color contrast, no sideways scroll |
| Some important pages, with the keyboard only | The focus is always visible and never covered |

GitHub Actions runs the same checks on every pull request. Run `task` to list all commands.

## Accessibility and speed

- **Accessibility:** the goal is WCAG 2.2 AA. Tests find many mistakes, but not all. Also try new pages with a keyboard and a screen reader.
- **Speed:** the goals are LCP under 2.5 s, INP under 200 ms and CLS under 0.1.
- **What makes a page heavy:** build first, then run `pnpm --filter web-customers exec next analyze`.
- **Large parts load on their own**, only when a page needs them: the map, the calendar, and the sample roads and places.
