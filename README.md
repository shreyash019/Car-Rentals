# Car Rentals

One website to get a car in three ways:

- **Cab:** a ride from A to B with our driver
- **Hourly:** a car and driver for a few hours or days
- **Self-drive:** pick a car at a centre and drive it yourself

> The frontend is in progress and runs on sample data. There are no real bookings or payments.

## Apps

Three Next.js apps that work as one website. Always open them through the customer app.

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
| `packages/demo-panel` | "Demo controls" at the top of every page |

Each app picks its data source in `lib/gateways.ts`. Replacing the mock with a real backend happens there.

## Run it

You need Node.js 24, [pnpm](https://pnpm.io) 10 and [Task](https://taskfile.dev).

```bash
task install
cp .env.example applications/web-customers/.env.local
task dev
```

Open http://localhost:3001. Changes to an app or to the shared package show up without a restart.

**Sample login:** the login page has a "Fill in a sample login" button, and the code page shows the code
to use. Never type a real password.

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
| `service-cab.jpg` | A passenger and a cab | 1600 × 1000 |
| `service-hourly.jpg` | A driver with a customer | 1200 × 1200 |
| `service-self-drive.jpg` | A person driving | 1600 × 1000 |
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

`task test:e2e` builds the customer and partner apps and goes through full trips in a real browser. The first run downloads the browser.

GitHub Actions runs the same checks on every pull request. Run `task` to list all commands.
