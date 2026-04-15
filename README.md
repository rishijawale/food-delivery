# Food Delivery System

Full-stack food delivery dashboard with:

- React + Vite frontend
- Express + MySQL backend
- Admin login for protected routes

## Local Development

1. Install root dependencies:

```bash
npm install
```

2. Install backend dependencies:

```bash
cd backend
npm install
cd ..
```

3. Create local environment file:

```bash
copy backend/.env.example backend/.env
```

4. Run backend:

```bash
cd backend
npm start
```

5. Run frontend in another terminal:

```bash
npm run dev
```

## Deployment on Vercel via GitHub

This repo is configured for full deployment on Vercel:

- frontend is built from Vite
- backend runs as serverless function through `api/[...all].cjs`

### Required Vercel Environment Variables

```text
DB_HOST=
DB_USER=
DB_PASSWORD=
DB_NAME=
ADMIN_USERNAME=
ADMIN_PASSWORD=
ADMIN_AUTH_SECRET=
FRONTEND_URL=https://<your-vercel-domain>
```

Do not commit `.env` files. Use only `.env.example` in Git.
