# CodeLoom

A next-generation browser-based code collaboration platform that transforms how development teams design, assemble, and iterate on complex applications. CodeLoom combines a visual drag-and-drop canvas with real-time collaborative editing, fine-grained version control, and AI-powered intelligence.

## Features

- **Visual Canvas** - Drag, drop, and connect code blocks (functions, APIs, databases) on an interactive canvas with instant live preview
- **Real-Time Collaboration** - Multiple users edit the same canvas simultaneously with conflict-free resolution and presence awareness
- **AI-Powered Suggestions** - Smart snippet ordering, dead code detection, and automatic CI/CD pipeline generation
- **Git Integration** - Import/export projects from Git repositories, commit changes, and manage branches directly from the canvas
- **Plugin API** - Extensible plugin system for custom block types, integrations, and workflow automations
- **Version History** - Visual diff of canvas state snapshots with restore capability
- **Live Preview** - Sandboxed iframe preview of combined block output with hot reload

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, React Flow, Monaco Editor, Zustand, Tailwind CSS |
| Backend | Node.js, Express, TypeScript, Socket.IO, Bull |
| Database | PostgreSQL, Redis |
| AI/ML | OpenAI API, TensorFlow.js (client-side) |
| Storage | AWS S3 / MinIO |
| CI/CD | GitHub Actions, Docker, Kubernetes |

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker (optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-org/codeloom.git
cd codeloom

# Install dependencies
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..

# Copy environment variables
cp .env.example .env

# Run database migrations
npm run migrate

# Seed the database (optional)
npm run seed

# Start development
npm run dev
```

### Docker

```bash
# Build and start all services
docker-compose up --build

# Run migrations
docker-compose exec server npm run migrate
```

## Project Structure

```
codeloom/
├── server/                 # Backend API server
│   ├── src/
│   │   ├── routes/         # REST API routes
│   │   ├── services/       # Business logic
│   │   ├── middleware/      # Auth, validation, error handling
│   │   ├── socket/         # WebSocket handlers
│   │   ├── workers/        # Background job processors
│   │   ├── graphql/        # GraphQL schema and resolvers
│   │   ├── plugins/        # Plugin runtime
│   │   └── utils/          # Shared utilities
│   └── tests/              # Server tests
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── store/          # Zustand state management
│   │   ├── hooks/          # Custom React hooks
│   │   ├── utils/          # Client utilities
│   │   └── styles/         # CSS/Tailwind styles
│   └── tests/              # Client tests
├── database/               # Database migrations and seeds
├── infra/                  # Kubernetes and monitoring configs
└── scripts/                # Utility scripts
```

## API Documentation

### REST Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Authenticate user |
| POST | /api/auth/register | Create account |
| GET | /api/projects | List user's projects |
| POST | /api/projects | Create project |
| GET | /api/projects/:id | Get project details |
| PUT | /api/projects/:id | Update project |
| DELETE | /api/projects/:id | Delete project |
| GET | /api/projects/:id/canvas | Get current canvas |
| POST | /api/projects/:id/canvas | Save canvas state |
| GET | /api/canvases/:id/snapshots | List snapshots |
| POST | /api/canvases/:id/snapshots | Create snapshot |
| POST | /api/canvases/:id/suggestions | Request AI suggestion |
| GET | /api/suggestions/:id | Poll suggestion result |
| POST | /api/plugins | Register a plugin |
| GET | /api/plugins | List available plugins |

### WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| canvas:update | Client→Server | Send OT/CRDT operations |
| canvas:state | Server→Client | Full state sync on join |
| canvas:presence | Server→Client | Other users' cursors |
| suggestion:new | Server→Client | New AI suggestion available |
| project:updated | Server→Client | Notify of project changes |

## Testing

```bash
# Run all tests
npm test

# Run server tests
npm run test:server

# Run client tests
npm run test:client

# Run E2E tests
cd server && npm run test:e2e
```

## Deployment

### Kubernetes

```bash
# Apply Kubernetes manifests
kubectl apply -f infra/k8s/

# Check deployment status
kubectl get pods -n codeloom
```

### Environment Variables

See `.env.example` for all required environment variables.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.
