# CODEXplus — Full-Stack Platform Monorepo

Enterprise digital platform monorepo for **CODEXplus** (`https://codexplus.site`), containing the React 19 frontend application and the Node.js/TypeScript Express + PostgreSQL REST API & CMS gateway.

---

## Repository Structure

```
CodeX-Plus/
├── Frontend/           # React 19, Vite, GSAP, Motion, Custom Design Tokens
│   ├── src/
│   │   ├── admin/      # Secure Admin Dashboard & Full-Site CMS Editor
│   │   ├── components/ # Header, modals, preloader, motion primitives
│   │   ├── context/    # Live CMS context, normalization & theme engine
│   │   ├── sections/   # Hero, About, Services, Work, FAQ, Team, Journal, Footer
│   │   └── data/       # Minimal structural schema & UI labels
│   └── public/         # SEO files (robots.txt, sitemap.xml, llms.txt) & media
│
└── Backend/            # Express, TypeScript, Zod Validation, PostgreSQL + JSON Fallback
    ├── src/
    │   ├── controllers/# Auth, inquiries, bookings, team & services controllers
    │   ├── routes/     # REST API routing (/api/cms, /api/contact, /api/bookings, etc.)
    │   ├── db/         # PostgreSQL + JSON dual persistence & base64 media extractor
    │   └── security/   # Signed HMAC admin auth & rate limiting
    └── package.json
```

---

## Getting Started

### 1. Frontend Setup
```bash
cd Frontend
npm install
npm run dev
```
Runs at `http://localhost:5173`.

### 2. Backend Setup
```bash
cd Backend
npm install
npm run dev
```
Runs at `http://localhost:5000`.

---

## Production Build

```bash
# Build Frontend
cd Frontend
npm run build

# Build Backend
cd ../Backend
npm run build
npm start
```
