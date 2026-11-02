# DiscoveryOS Component Library (`frontend/src/components/`)

This directory contains the modular React component library for DiscoveryOS, styled according to the **Royal Iris & Violet design system (light variant)**.

---

## Component Categories

```
src/components/
├── ui/                     # Design System Primitives
│   ├── Button.tsx          # Primary (black fill), Outline (black border), Ghost, Danger
│   ├── Card.tsx            # #F5F3FF surface with #7C3AED left-border accent
│   ├── Badge.tsx           # Semantic badges (green/amber/red) & gold brand badges
│   └── Input.tsx           # High-contrast form input with #1E1B4B focus border
│
├── layout/                 # Application Shell & Navigation
│   ├── AppShell.tsx        # Persistent sidebar with active violet indicator (#7C3AED)
│   ├── ProfileDropdown.tsx # Instant 1-click researcher profile & RBAC switcher
│   └── NotificationDropdown.tsx # Alerts, stage transitions, and system events
│
├── auth/                   # Authentication & Security
│   ├── ProtectedRoute.tsx  # JWT authentication guard redirecting unauthenticated users
│   └── SecurityPolicyModal.tsx # Enterprise security compliance & data retention terms
│
├── common/                 # Cross-Application Shared Widgets
│   ├── AgentActivityConsole.tsx # Multi-agent event mesh with time-travel replay scrubber
│   ├── ChatbotDrawer.tsx   # Raja AI Research Assistant (floating Alt + C drawer)
│   ├── ChatMessageRenderer.tsx  # Markdown, code syntax, and citation renderer
│   ├── DatabaseBackupCard.tsx   # 1-Click SQLite snapshot & JSON dump manager
│   ├── GlobalSearch.tsx    # Modal search querying papers, gaps, and hypotheses
│   ├── AutomationHud.tsx   # Floating keyboard automation trigger indicator
│   ├── AutomationKeyboardModal.tsx # Shortcut cheat sheet and automation key actions
│   ├── WorkflowTourModal.tsx    # Interactive onboarding walkthrough for new researchers
│   ├── Toast.tsx           # Transient success/error notification banners
│   ├── EmptyState.tsx      # Clean placeholder state for empty tables or filters
│   └── ErrorBoundary.tsx   # React rendering error boundary
│
└── [domain]/               # Pipeline Stage Feature Sections
    ├── ideas/              # Stage 1: IdeaGenerationSection.tsx
    ├── knowledge/          # Stage 2: KnowledgeCollectionSection.tsx, KnowledgeGraphView.tsx,
    │                       #          PaperDetailModal.tsx, PaperComparisonModal.tsx
    ├── gaps/               # Stage 3: GapAnalysisSection.tsx
    ├── hypotheses/         # Stage 4: HypothesisGenerationSection.tsx, HypothesisComparisonModal.tsx
    ├── experiments/        # Stage 5: ExperimentDesignSection.tsx, ExperimentGanttChart.tsx
    ├── patents/            # Stage 6: PatentCheckSection.tsx
    ├── groups/             # CreateGroupModal.tsx, InviteMemberModal.tsx
    └── feedback/           # Stage 7: WorkflowFeedbackSection.tsx
```
