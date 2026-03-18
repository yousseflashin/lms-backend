# LMS Chemistry Backend

This repository contains the backend API for the LMS Chemistry project.

## 🚀 Getting Started

1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Configure environment variables (create a `.env` file based on `.env.example`):
   - `DATABASE_URL`
   - `PORT`
   - Any other required variables (see `backend/src/configs`)

3. Start the server:
   ```bash
   npm run dev
   ```

## 🧱 Project Structure

- `src/` – application source code
- `src/configs/` – configuration (database, server, etc.)
- `src/routes/` – API routes
- `src/service/` – business logic
- `src/utils/` – utilities and helpers

## 📦 Deployment

Use environment-specific configuration and ensure the database is migrated and seeded before starting.

---

> This README is intended for the backend-only repository extracted from the monorepo.
