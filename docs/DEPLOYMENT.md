# Deployment

## Prerequisites

- Docker and Docker Compose installed on your server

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
   MINIO_ACCESS_KEY=youraccesskey
   MINIO_SECRET_KEY=yoursecretkey
   NEXT_PUBLIC_API_URL=http://your-domain:8080/api  # or your production URL
   NODE_ENV=production
   ```

3. **Start services**
   ```bash
   docker-compose up -d
   ```

4. **Verify**
   ```bash
   docker-compose ps
   curl http://your-server:8080/api/health
   ```

## Access

- Frontend: http://your-server:3000
- API: http://your-server:8080/api
- MinIO Console: http://your-server:9001

## Common Commands

```bash
# View logs
docker-compose logs -f

# Stop
docker-compose down

# Restart
docker-compose restart

# Rebuild after code changes
docker-compose up -d --build
```

## Backup

```bash
# MongoDB
docker-compose exec mongodb mongodump \
  --username=admin \
  --password=YourPassword \
  --out=/backup

# MinIO
docker-compose exec nginx-minio mc mirror \
  minio/wacbi-bucket /backup/minio
```
