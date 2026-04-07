# MillionMiles — Japanese Car Marketplace

## СТек

- **Framework**: Next.js 16 (App Router, RSC, Turbopack)
- **Language**: TypeScript (functional style, no classes)
- **Database**: PostgreSQL 16 via Prisma 7
- **Scraper**: Cheerio + Axios with node-cron
- **Auth**: JWT (jose) with httpOnly cookies
- **Styling**: TailwindCSS 4
- **Validation**: Zod
- **Formatting / lint**: Prettier + ESLint (`eslint-config-next`, `eslint-config-prettier`)

## Запуск

```bash
cp .env.example .env
npm run setup && npm run db:seed && npm run dev
```

## Scripts

| Command                | Description                                                              |
| ---------------------- | ------------------------------------------------------------------------ |
| `npm run dev`          | Start Next.js dev server                                                 |
| `npm run build`        | Production build                                                         |
| `npm run lint`         | ESLint                                                                   |
| `npm run format`       | Prettier — записать форматирование                                       |
| `npm run format:check` | Prettier — проверка без записи                                           |
| `npm run check:deps`   | Unused dependencies (Prisma/Tailwind ignored as tooling false positives) |
| `npm run start`        | Start production server                                                  |
| `npm run setup`        | Start DB + generate client + push schema                                 |
| `npm run db:generate`  | Generate Prisma client                                                   |
| `npm run db:push`      | Push schema to database                                                  |
| `npm run db:migrate`   | Run Prisma migrations                                                    |
| `npm run db:studio`    | Open Prisma Studio                                                       |
| `npm run db:seed`      | Insert sample car data                                                   |
| `npm run scraper`      | Start scraper with cron (every hour)                                     |
| `npm run scraper:once` | Run scraper once and exit                                                |

## API Endpoints

### `POST /api/auth/login`

### `GET /api/cars`

### `POST /api/auth/logout`
