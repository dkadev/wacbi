# Deployment

## Prerequisites

- Docker and Docker Compose installed on your server
- Node.js 24 is not required on the server (both apps run in containers)

## Setup

1. **Clone repository**
   ```bash
   git clone https://github.com/yourusername/wacbi.git
   cd wacbi
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   nano .env  # Edit with strong credentials
   ```

   Key variables to set:
   ```env
   MONGO_INITDB_ROOT_USERNAME=admin
   MONGO_INITDB_ROOT_PASSWORD=strongpassword
   S3_ACCESS_KEY=GKyouraccesskey
   S3_SECRET_KEY=yoursecretkey
   S3_BUCKET_NAME=wacbi-bucket
   MEDIA_PUBLIC_URL=http://your-server:3900/wacbi-bucket/  # browser-reachable Garage URL
   NEXT_PUBLIC_API_URL=http://your-server:8080/api      # browser-reachable API URL
   NODE_ENV=production
   ```

3. **Regenerate Garage secrets** (the committed `garage/garage.toml` contains
   development-only secrets):
   ```bash
   nano garage/garage.toml
   # rpc_secret:   openssl rand -hex 32
   # admin_token:  openssl rand -base64 32
   ```

4. **Start services**
   ```bash
   docker compose up -d --build
   ```

   Public URLs (`NEXT_PUBLIC_*`, `MEDIA_PUBLIC_URL`) are embedded into the
   frontend image at build time; rebuild the `app` service after changing
   them.

5. **Verify**
   ```bash
   docker compose ps
   curl http://your-server:8080/api/health
   ```

## Access

- Frontend: http://your-server:3000
- API: http://your-server:8080/api
- Garage S3 API: http://your-server:3900
- Garage admin GUI: http://your-server:3903 (login with `admin_token` from `garage/garage.toml`)

## Common Commands

```bash
# View logs
docker compose logs -f

# Stop
docker compose down

# Restart
docker compose restart

# Rebuild after code changes
docker compose up -d --build
```

## Backup

```bash
# MongoDB
docker compose exec mongodb mongodump \
  --username=admin \
  --password=YourPassword \
  --out=/backup

# Garage (S3): sync with any S3-compatible client, e.g. awscli
AWS_ENDPOINT_URL=http://your-server:3900 \
AWS_DEFAULT_REGION=garage \
AWS_ACCESS_KEY_ID=youraccesskey \
AWS_SECRET_ACCESS_KEY=yoursecretkey \
aws s3 sync s3://wacbi-bucket /backup/garage
```
