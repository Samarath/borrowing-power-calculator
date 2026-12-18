# Borrowing Power Calculator

A full-stack multi-lender borrowing power calculator for Australian mortgage brokers, featuring deterministic servicing and DTI calculations, persistent client scenarios, and a tool-calling AI scenario assistant.

## Live Deployment

- **Frontend (Vercel):** https://borrowing-power.vercel.app
- **Backend API (Render Docker):** https://borrowing-power-api.onrender.com/api/lenders
- **Database:** Neon PostgreSQL

> **Note:** The backend runs on Render's free tier and spins down after 15 minutes of inactivity. The first request after an idle period may take 30–50 seconds to wake up.

---

## Architecture & Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS v4, `react-markdown` + `remark-gfm`
- **Backend:** NestJS, TypeScript, Prisma 7 (`@prisma/adapter-pg`), Jest
- **Database:** PostgreSQL (local Docker Compose / production Neon)
- **AI Assistant:** Groq SDK (`openai/gpt-oss-120b`) with deterministic function calling
- **DevOps:** Docker (`backend/Dockerfile`) + GitHub Actions CI/CD (`.github/workflows/ci.yml`)

### Project Structure

```text
borrowing-power-calculator/
├── backend/                  # NestJS REST API, Prisma schema, calculator engine, AI service
│   ├── prisma/               # Schema, migrations, and lender seed script
│   ├── src/
│   │   ├── calculator/       # Pure deterministic servicing + DTI engine & Jest unit tests
│   │   ├── lenders/          # Lender rules endpoint (seeded in PostgreSQL)
│   │   ├── scenarios/        # Saved scenario CRUD + server-side recalculation
│   │   └── ai/               # Groq tool-calling assistant, guardrails, and AiCallLog
│   └── Dockerfile            # Node 24 container; runs prisma migrate deploy + seed on boot
├── frontend/                 # Next.js client dashboard, form validation, AI chat UI
├── .github/workflows/ci.yml  # Automated test, lint, build, and Render deploy hook
└── docker-compose.yml        # Local PostgreSQL 16 container
