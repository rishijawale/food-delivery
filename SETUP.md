# Food Delivery System Setup

This project contains a React + Vite frontend and an Express + MySQL backend with admin login.

## Local Setup

1. Create database and seed data:

```bash
mysql -u root -p < backend/database.sql
```

2. Install dependencies:

```bash
# root app (frontend + Vercel serverless runtime deps)
npm install

# local backend runtime
cd backend
npm install
cd ..
```

3. Configure environment file:

```bash
copy backend/.env.example backend/.env
```

Update `backend/.env` values for your machine and set secure admin credentials.

4. Run backend:

```bash
cd backend
npm start
```

5. Run frontend in a separate terminal:

```bash
npm run dev
```

Frontend: `http://localhost:5173`
Backend: `http://localhost:5000`

## Admin Auth Defaults

- `ADMIN_USERNAME` defaults to `admin`
- `ADMIN_PASSWORD` defaults to `change-me`

Set both in `backend/.env` before production.

## Vercel Deployment (Full Stack via GitHub)

This repository is configured so Vercel can serve:

- static frontend from Vite build output
- backend API via serverless function at `api/[...all].cjs`

### Steps

1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Keep root as project directory.
4. Add environment variables in Vercel Project Settings:

```text
DB_HOST=
DB_PORT=3306
DB_USER=
DB_PASSWORD=
DB_NAME=
DB_SSL=true
DB_SSL_CA=
ADMIN_USERNAME=
ADMIN_PASSWORD=
ADMIN_AUTH_SECRET=
FRONTEND_URL=https://<your-vercel-domain>
```

For Google Cloud SQL MySQL:

1. Create a public IP on the Cloud SQL instance, or use a connector-based backend outside Vercel.
2. Add your instance IP or hostname to `DB_HOST`.
3. Set `DB_SSL=true`.
4. Paste the Cloud SQL server CA certificate into `DB_SSL_CA` if you want strict verification.
5. Keep `DB_PORT=3306` unless your provider uses a different port.

5. Deploy.

## Security Notes

- Do not commit `.env` files.
- Only commit `.env.example` placeholders.
- Use strong values for `ADMIN_PASSWORD` and `ADMIN_AUTH_SECRET`.
