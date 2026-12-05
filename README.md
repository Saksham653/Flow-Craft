# FlowCraft — AI Content Pipeline Platform

> Chain AI stages into intelligent content pipelines powered by **Groq** (free, blazing fast).
> Each stage feeds its output to the next — producing compounding quality no single prompt achieves.

**Live app:** [flow-craft-theta.vercel.app](https://flow-craft-theta.vercel.app/) (sign in to build a pipeline)

---

## ✨ Features

- **5-stage content pipelines** — Blog, Product Launch, Technical Docs, Email Campaign
- **Context chaining** — each stage receives the full output of the previous stage
- **5 writing personas** — Marketer, Journalist, Tech Writer, Storyteller, Executive
- **Powered by Groq** — llama-3.3-70b-versatile, ~500 tokens/sec, **free tier available**
- **Full auth** — Clerk (email, Google, GitHub)
- **Persistence** — all pipeline sessions saved to PostgreSQL via Prisma
- **Credit system** — 5 free pipelines, Pro plan via Stripe
- **Export view** — all stages assembled into one copyable document

---

## 🚀 Quick Start

### 1. Get your free Groq API key

1. Go to **[console.groq.com](https://console.groq.com)**
2. Sign up (free, no credit card)
3. Create a new API key

### 2. Clone & install

```bash
git clone https://github.com/your-org/flowcraft.git
cd flowcraft
npm install
```

### 3. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local` — at minimum you need:
```env
GROQ_API_KEY=gsk_...          # From console.groq.com (FREE)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
DATABASE_URL=postgresql://...
```

### 4. Set up database

```bash
# Push schema (use Neon.tech or Supabase for free PostgreSQL)
npx prisma db push

# Generate Prisma client
npx prisma generate
```

### 5. Run

```bash
npm run dev
# Open http://localhost:3000
```

---

## 🗂️ Project Structure

```
flowcraft/
├── app/
│   ├── (auth)/               # Sign-in / sign-up pages
│   ├── (dashboard)/
│   │   ├── dashboard/        # Template + persona + input selector
│   │   ├── pipeline/         # Pipeline runner (stage execution UI)
│   │   └── history/          # Past pipeline sessions
│   ├── api/
│   │   ├── pipeline/
│   │   │   ├── run/          # POST — execute a pipeline stage (Groq)
│   │   │   └── history/      # GET/DELETE — pipeline sessions
│   │   └── user/             # GET — credit balance & stats
│   └── globals.css
├── lib/
│   ├── pipeline.ts           # Templates, personas, prompt engine (25 prompts)
│   ├── groq.ts               # Groq SDK wrapper with retry & error handling
│   ├── prisma.ts             # Prisma client singleton
│   └── credits.ts            # Credit check/consume logic
├── prisma/
│   └── schema.prisma         # User, Pipeline, PipelineStage models
├── middleware.ts              # Clerk auth protection
├── Dockerfile
└── docker-compose.yml
```

---

## 🔑 Environment Variables

| Variable | Required | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | ✅ | [console.groq.com](https://console.groq.com) — **FREE** |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ | [dashboard.clerk.com](https://dashboard.clerk.com) |
| `CLERK_SECRET_KEY` | ✅ | [dashboard.clerk.com](https://dashboard.clerk.com) |
| `DATABASE_URL` | ✅ | [neon.tech](https://neon.tech) or [supabase.com](https://supabase.com) — both free |
| `STRIPE_API_KEY` | Optional | [stripe.com](https://stripe.com) |
| `STRIPE_WEBHOOK_SECRET` | Optional | Stripe dashboard |

---

## 🚢 Deployment

### Vercel (Easiest)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Add env vars in Vercel dashboard, or:
vercel env add GROQ_API_KEY
```

### Railway

```bash
npm i -g @railway/cli
railway login && railway init
railway add --plugin postgresql
railway variables set GROQ_API_KEY=gsk_...
railway up
```

### Docker

```bash
# Build and run with docker-compose
docker-compose up --build

# Or standalone
docker build -t flowcraft .
docker run -p 3000:3000 --env-file .env.local flowcraft
```

---

## 💰 Groq Free Tier Limits

| Limit | Value |
|---|---|
| Requests/day | 6,000 |
| Requests/minute | 30 |
| Tokens/minute | 6,000 |
| Cost | **$0** |

A full 5-stage pipeline uses ~5 requests. So you get ~1,200 free pipelines/day.

---

## 🛠️ Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 14 (App Router) |
| AI | Groq SDK — `llama-3.3-70b-versatile` |
| Auth | Clerk |
| Database | PostgreSQL + Prisma ORM |
| Payments | Stripe |
| Styling | Tailwind CSS + CSS variables |
| Fonts | Playfair Display + IBM Plex Mono + Outfit |
| Hosting | Vercel / Railway / Docker |

---

## License

MIT
