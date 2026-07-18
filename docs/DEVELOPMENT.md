# Development Setup

## Prerequisites

- Node.js 18+
- Docker and Docker Compose

## Quick Start

### 1. Start Backend Services

```bash
docker-compose up -d mongodb nginx-minio minio1
```

This starts:
- MongoDB on port 27017
- MinIO on port 9000
- MinIO Console on port 9001

### 2. Configure Backend

```bash
cd api
cp .env.example .env
# Edit .env with credentials matching docker-compose.yml
npm install
npm run dev
```

API runs on http://localhost:8080

### 3. Configure Frontend

In another terminal:

```bash
cd app
npm install
# Create .env.local
cat > .env.local << EOF
NEXT_PUBLIC_API_URL=http://localhost:8080/api
EOF
npm run dev
```

Frontend runs on http://localhost:3000

## Useful Commands

### Start/Stop Services

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f mongodb
docker-compose logs -f nginx-minio
```

### Access Database

```bash
# MongoDB shell
docker-compose exec mongodb mongosh

# Common commands
db.chats.find()                    # List all chats
db.chats.deleteOne({_id: ObjectId('...')})  # Delete chat
```

### Access MinIO

- Console: http://localhost:9001
- Credentials: minioadmin / minioadmin123

### Build & Start

```bash
# Backend
cd api && npm run dev

# Frontend
cd app && npm run dev

# Production build
cd app && npm run build && npm start
```

## Environment Variables

**api/.env** (see api/.env.example):
```
MONGODB_URI=mongodb://admin:password@localhost:27017/
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_BUCKET_NAME=wacbi-bucket
```

**app/.env.local**:
```
NEXT_PUBLIC_API_URL=http://localhost:8080/api
```

## Troubleshooting

**Port already in use:**
```bash
lsof -i :3000      # Find process
kill -9 <PID>      # Kill it
```

**MongoDB connection failed:**
```bash
docker-compose logs mongodb
docker-compose restart mongodb
```

**API not responding:**
```bash
curl http://localhost:8080/api/health
docker-compose logs api
```

That's it! Start developing. For API documentation, see the Wiki.
