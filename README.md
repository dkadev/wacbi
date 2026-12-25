<p align="center">
  <img src="./docs/logo.svg" alt="WACBI logo" width="160" height="160">
</p>

# WACBI - WhatsApp Chat Backup Inspector

A web application to upload, store, and visualize WhatsApp chat backups.

## Features

- Upload WhatsApp chat backup files (.zip)
- Store and retrieve messages from MongoDB
- Store and manage media attachments via Garage (S3-compatible, self-hosted)
- Browse chat history with a modern web interface
- Search and manage chats
- View attachments within conversations

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS, Shadcn/ui
- **Backend**: Node.js 24, Express 5
- **Database**: MongoDB 8
- **Storage**: Garage (S3-compatible, AGPL-3.0, self-hosted)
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
   docker compose up -d --build
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - API: http://localhost:8080/api
   - Garage admin GUI: http://localhost:3903 (login with `admin_token` from `garage/garage.toml`)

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

## 📝 License

See LICENSE file for details.

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or pull requests.

Check the [development docs](./docs/DEVELOPMENT.md) to get your environment set up, then open a Pull Request with your changes.
