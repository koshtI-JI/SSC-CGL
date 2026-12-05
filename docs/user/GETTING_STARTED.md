# Getting Started — Path to CGL (v2.5.0)

## Prerequisites
- Node.js `>= 22`
- npm `>= 10`

## 1. Install & Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser. The dev server (`tsx server.ts`) serves both the React application and the local API/WebSocket gateway (`/api/*`, `/ws/groups`).

## 2. Configure Optional Server Environment Variables
Copy `.env.example` to `.env` (never commit `.env`):
- **Local Development**: Leave `GITHUB_STORAGE_TOKEN` unset to run in isolated `local_gateway_fs` mode (writes under `.private-data-local/private-data/v1/`).
- **Private GitHub Storage Mode**: Set `GITHUB_STORAGE_TOKEN`, `GITHUB_STORAGE_OWNER`, `GITHUB_STORAGE_REPO`, `GITHUB_STORAGE_BRANCH`, `GATEWAY_SESSION_SECRET`, and `ADMIN_GATEWAY_SECRET` on the server host only.

## 3. Portal Entry Routes
- `/` — Student sign-in & Student Dashboard
- `/om` — Admin Control Center (strictly isolated from student routes)
- `/dest-simulator` — SSC CGL DEST Typing & Computer Knowledge Simulator
- `/?groupRoom=XXXX-XXXX` — Direct invite link into the Group Mock Test room join tab

## 4. Verify Health & Tests
```bash
curl http://localhost:3000/api/health
npm test
npm run lint
npm run privacy:check
```
