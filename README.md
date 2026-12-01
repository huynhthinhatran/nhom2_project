# nhom2_project

Recipe Book with "What Can I Cook?": a web app for students who cook for themselves.
See [docs/PRD.md](docs/PRD.md) for the full spec.

## Requirements

- Windows with Git Bash
- Node.js **24** (recommended), or 22.13 or newer within version 22. npm comes with Node.

Check your version:

```bash
node -v
```

## Setup (once, after cloning)

Run these in Git Bash, starting from the repo root.

1. Install dependencies for both client and server:

   ```bash
   npm install
   ```

2. Create your local environment file. The defaults work as they are.
   Do not commit `server/.env`.

   ```bash
   cp server/.env.example server/.env
   ```

3. Create the SQLite database and generate the Prisma client:

   ```bash
   cd server
   npx prisma migrate dev
   cd ..
   ```

   This creates `server/prisma/dev.db`. The database starts empty.

## Run

From the repo root:

```bash
npm run dev
```

Open <http://localhost:5173>. This one command starts both the client (port 5173) and the
API server (port 3000). Press `Ctrl+C` to stop them.

## Lint

From the repo root:

```bash
npm run lint
```

## After pulling new changes

- If `package.json` or `package-lock.json` changed, run `npm install` again.
- If `server/prisma/` changed, repeat setup step 3.

## Troubleshooting

- **The server reports that `.env` is not found:** do setup step 2.
- **`DATABASE_URL` not found:** check that `server/.env` exists, and run Prisma from `server/`.
- **`Port 5173 is already in use`, or `EADDRINUSE` for port 3000:** stop the other program
  using that port (often an earlier `npm run dev`). The app does not switch ports automatically.
- **Prisma says the environment is non-interactive:** in place of `npx prisma migrate dev`, run
  these from `server/`:

  ```bash
  npx prisma migrate deploy
  npx prisma generate
  ```
