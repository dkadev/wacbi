# WACBI - WhatsApp Chat Backup Inspector

A web application to upload, store, and visualize WhatsApp chat backups.

## Features

- Upload WhatsApp chat backup files (.zip)
- Store and retrieve messages from MongoDB
- Store and manage media attachments via MinIO
- Browse chat history with a modern web interface
- Search and manage chats
- View attachments within conversations

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS, Shadcn/ui
- **Backend**: Node.js, Express
- **Database**: MongoDB
- **Storage**: MinIO (S3-compatible)
- **Deployment**: Docker & Docker Compose

## Quick Start

### Using Docker (Recommended)

1. **Clone and setup**
   ```bash
   git clone https://github.com/yourusername/wacbi.git
   cd wacbi
   cp .env.example .env
   ```

2. **Start services**
   ```bash
   docker-compose up -d
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - API: http://localhost:8080/api
   - MinIO Console: http://localhost:9001 (minioadmin/minioadmin123)

### Environment Variables

Create `.env` from `.env.example` and customize:

```env
MONGO_INITDB_ROOT_USERNAME=admin
MONGO_INITDB_ROOT_PASSWORD=changeme123
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin123
MINIO_BUCKET_NAME=wacbi-bucket
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NODE_ENV=production
```

## Contributing

Want to contribute? Check the [development docs](./docs/DEVELOPMENT.md) to get your environment set up, then open a Pull Request with your changes.

## Roadmap

- [ ] Full-text search in messages
- [ ] Advanced chat filtering (date range, participants)
- [ ] Pagination in chats table
- [ ] Lazy loading for large chat histories
- [ ] Dark mode UI
- [ ] Chat export (PDF, CSV)

## Documentation

For more detailed information:

- **[Development Setup](./docs/DEVELOPMENT.md)** - Local development environment
- **[Deployment Guide](./docs/DEPLOYMENT.md)** - Production deployment

## License

MIT License - See LICENSE file for details

---

**Questions?** Open an issue or check the [documentation](./docs).
