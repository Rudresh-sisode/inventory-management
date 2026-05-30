# Practical Round Setup

This repository is scaffolded with **T3** and configured for the practical round stack:

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui
- Redux Toolkit
- PostgreSQL via Prisma
- MongoDB via raw `mongodb` driver (no ORM)

## 1. Install dependencies

```bash
npm install
```

## 2. Configure environment

Copy `.env.example` to `.env` and update values if needed.

Required variables:

- `DATABASE_URL` (PostgreSQL)
- `MONGODB_URI` (MongoDB)
- `MONGODB_DB_NAME` (MongoDB database name)

## 3. Start local databases

```bash
npm run db:start
```

This runs `docker compose up -d` and starts both services from `docker-compose.yml`:

- PostgreSQL on `localhost:5434`
- MongoDB on `localhost:27017`

To stop them:

```bash
npm run db:stop
```

## 4. Initialize Prisma schema

```bash
npm run db:push
```

## 5. Seed default user in both databases

```bash
npm run db:seed
```

This seeds a default user in PostgreSQL table `user` and MongoDB collection `user`:

- email: `vishwas@yopmail.com`
- password: `Test@123`

## 6. Run app

```bash
npm run dev
```

Open `http://localhost:3000`.

## Health check endpoint

`GET /api/health` returns status for both databases.
