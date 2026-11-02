# DiscoveryOS Frontend (`frontend/`)

The DiscoveryOS frontend is a high-performance scientific web application engineered with **Next.js 14 (App Router)**, **React 18**, **TypeScript**, and **Tailwind CSS**. It follows the **Royal Iris & Violet design system (light variant)** featuring a pure white page canvas (`#FFFFFF`), light gray card surfaces (`#F5F3FF`) accented with thin iris violet left-borders (`#7C3AED`), high-contrast black primary buttons (`#1E1B4B`), and semantic confidence badges (green/amber/red).

---

## Folder Layout

```
frontend/
├── src/
│   ├── app/                    # Next.js 14 App Router routes & layouts
│   │   ├── (auth)/             # Login & Signup pages
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── admin/              # Direct system administrator portal
│   │   ├── dashboard/          # Researcher discovery workspace
│   │   │   ├── page.tsx        # Dashboard overview & active initiatives
│   │   │   ├── projects/[id]/  # 7-Stage interactive research initiative workspace
│   │   │   ├── ideas/          # Stage 1: Idea Inception & Framing
│   │   │   ├── knowledge/      # Stage 2: Literature Harvesting & 2D/3D Citation Graph
│   │   │   ├── gaps/           # Stage 3: Research Whitespace Radar
│   │   │   ├── hypotheses/     # Stage 4: Bayesian Hypothesis Generator
│   │   │   ├── experiments/    # Stage 5: Protocol Designer & 28-Day Gantt Schedule
│   │   │   ├── patents/        # Stage 6: USPTO Prior-Art & FTO Intelligence
│   │   │   ├── groups/         # Collaborative Lab Teams & Shared Projects
│   │   │   ├── admin/          # Admin governance, database snapshots & feedback analytics
│   │   │   └── settings/       # Researcher profile & system configuration
│   │   ├── globals.css         # Global Tailwind styles and Royal Iris & Violet CSS variables
│   │   ├── layout.tsx          # Root HTML shell with AuthContext provider
│   │   └── page.tsx            # Public landing & feature showcase page
│   ├── components/             # Reusable UI component library (see components/README.md)
│   │   ├── ui/                 # Core primitive components (Button, Card, Badge, Input)
│   │   ├── layout/             # Shell navigation (AppShell, ProfileDropdown, Notifications)
│   │   ├── common/             # Platform-wide widgets (AgentActivityConsole, ChatbotDrawer, Search)
│   │   ├── auth/               # Protected route guards and security modals
│   │   └── [stage]/            # Domain stage sections (ideas, knowledge, gaps, etc.)
│   ├── contexts/               # React Contexts (AuthContext for JWT and role-switching)
│   ├── hooks/                  # Custom React hooks (useKeyboardAutomation for shortcuts)
│   ├── lib/                    # Client libraries (api.ts axios gateway, cookies, paperUtils)
│   └── types/                  # TypeScript interface declarations
├── tailwind.config.ts          # Tailwind theme tokens & color schemes
└── next.config.mjs             # Next.js compiler & proxy configuration
```

---

## Running the Frontend

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Ensure `NEXT_PUBLIC_API_URL` points to your backend instance:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 3. Launch Development Server
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

### 4. Production Build & Verification
```bash
npm run build
```
Compiles and validates all 17 static and dynamic routes.
