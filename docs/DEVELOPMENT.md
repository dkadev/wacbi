# Development Setup

## Prerequisites

- Node.js 24
- Docker and Docker Compose

## Quick Start

### 1. Start Backend Services

```bash
docker compose up -d --build garage mongodb
```

This starts:
- Garage (S3-compatible storage) on port 3900, admin GUI on port 3903
- MongoDB on port 27017

Garage automatically creates the access key and bucket from the `S3_*`
variables in your `.env` file.

### 2. Configure Backend

```bash
cd api
cp .env.example .env
# Edit .env with credentials matching .env in the project root
npm install
npm run dev
```

API runs on http://localhost:8080

### 3. Configure Frontend

In another terminal:

```bash
cd app
cp .env.example .env.local
npm install
npm run dev
```

Frontend runs on http://localhost:3000

The frontend build embeds the browser-reachable URLs from `.env.local`
(`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_MEDIA_URL`).

Chat sender styling is driven by two more build-time variables from
`.env.local`:

- `NEXT_PUBLIC_ACCOUNT_NAME` - the author name treated as "you" in
  conversations. Empty or unset means no message is treated as sent by
  the account owner until a name is set on the Settings page.
- `NEXT_PUBLIC_SENDER_BUBBLES` - whether sender-side bubble styling is
  applied at all. `false` or `0` disables it; any other value (or
  leaving it unset) enables it.

Both act as defaults only: users can override them on the Settings
page, and the overrides are stored per browser (localStorage), never
on the server.

## Useful Commands

### Start/Stop Services

```bash
# Start all services
docker compose up -d --build

# Stop all services
docker compose down

# View logs
docker compose logs -f mongodb
docker compose logs -f garage
```

### Access Database

```bash
# MongoDB shell
docker compose exec mongodb mongosh

# Common commands
db.chats.find()                    # List all chats
db.chats.deleteOne({_id: ObjectId('...')})  # Delete chat
```

### Backfill Chat Metadata

Chats uploaded before chat filtering was introduced lack the `participants`
and parsed date fields used by the chats table filters. Fill them in with:

```bash
cd api
npm run backfill
```

The script is idempotent: it only touches documents that are still missing
the fields, and it also ensures the `firstMessageAt`, `lastMessageAt`, and
`participants` indexes. Rerunning after a complete backfill reports 0
updates. The added fields are additive, so rolling back to an older build
is safe without undoing the backfill.

### Access Garage

- Admin GUI: http://localhost:3903
- Login: the `admin_token` value from `garage/garage.toml`
- S3 API (used by the app and any S3 client): http://localhost:3900
- Bucket and key are created automatically on first start

### Build & Start

```bash
# Backend
cd api && npm run dev

# Frontend
cd app && npm run lint && npx tsc --noEmit && npm run build && npm start

# Production build
cd app && npm run build && npm start
```

## Environment Variables

**api/.env** (see api/.env.example):
```
MONGODB_URI=mongodb://admin:password@localhost:27017/
S3_ENDPOINT_URL=http://localhost:3900
S3_REGION=garage
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
S3_BUCKET_NAME=wacbi-bucket
MEDIA_PUBLIC_URL=http://localhost:3900/wacbi-bucket/
```

**app/.env.local**:
```
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_MEDIA_URL=http://localhost:3900/wacbi-bucket/
NEXT_PUBLIC_ACCOUNT_NAME=
NEXT_PUBLIC_SENDER_BUBBLES=true
```

## Troubleshooting

**Port already in use:**
```bash
lsof -i :3000      # Find process
kill -9 <PID>      # Kill it
```

**MongoDB connection failed:**
```bash
docker compose logs mongodb
docker compose restart mongodb
```

**API not responding:**
```bash
curl http://localhost:8080/api/health
docker compose logs api
```

That's it! Start developing. For API documentation, see the Wiki.
