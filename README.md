# Car Rentals

One website to get a car in three ways:

- **Cab:** a ride from A to B with our driver
- **Hourly:** a car and driver for a few hours or days
- **Self-drive:** pick a car at a centre and drive it yourself

> The frontend is in progress and will run on sample data. There are no real bookings or payments.

## Apps

Three Next.js apps that work as one website. Always open them through the customer app.

| App | Users | Address |
|---|---|---|
| `applications/web-customers` | Customers | http://localhost:3001 |
| `applications/web-providers` | Partners and drivers | http://localhost:3001/providers |
| `applications/web-admin` | Admins and centre staff | http://localhost:3001/admin |

Shared components and the theme live in [`packages/ui-package`](packages/ui-package/README.md).

## Run it

You need Node.js 24, [pnpm](https://pnpm.io) 10 and [Task](https://taskfile.dev).

```bash
task install
cp .env.example applications/web-customers/.env.local
task dev
```

Open http://localhost:3001. Changes to an app or to the shared package show up without a restart.

To use Docker instead, run `task docker:up`.

## Check your work

```bash
task lint
task typecheck
task build
```

GitHub Actions runs the same checks on every pull request. Run `task` to list all commands.
