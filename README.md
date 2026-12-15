# Teen Budget Tracker

A seasonal savings tracker for goals, contributions, expenses, and daily activity. Theme and budget data are stored in the browser's local storage.

## Run locally

1. Install Node.js 20.11 or newer.
2. Run `npm install`.
3. Run `npm run dev` and open the local URL printed in the terminal.

To create and serve a production build, run `npm run build` followed by `npm start`.

The app does not need a database for normal use. `npm run db:push` is only for the optional Drizzle/PostgreSQL schema and requires `DATABASE_URL`.
