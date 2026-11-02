# DiscoveryOS Accounts App (`backend/accounts/`)

The **Accounts** application manages user identity, researcher profiles, authentication, and platform administrative governance within DiscoveryOS. It implements secure JSON Web Token (JWT) authentication with token rotation, multi-tenant role-based access control (RBAC) across three primary researcher tiers (System Administrator / PI, Lead Scientist, Associate Professor), instant account switching for seamless multi-user collaboration, and comprehensive administrative telemetry and security audit logging.

## Key Models
- **`UserProfile`** (`models.py`): One-to-one extension of Django's built-in `User` model storing academic credentials, department, institution, professional biography, assigned role (`ADMIN`, `SCIENTIST`, `PROFESSOR`), and user-specific interface preferences.
- **`LoginAuditLog`** (`models.py`): Immutable security ledger logging authentication events with IP addresses, user agents, login timestamps, and status flags.

## Main Services & Views
- **Authentication**: `SignupView`, `LoginView`, `LogoutView`, `CurrentUserView`, `SwitchAccountView` (`views.py`).
- **Token Lifecycle**: `TokenRefreshView` (`rest_framework_simplejwt`).
- **Administrative Governance & Diagnostics**: `AdminStatsView`, `AdminTaskHealthView`, `AdminApiHealthView`, `AdminFlaggedOutputView`, `AdminUserManagementView`, `AdminAuditLogsView`, `AdminMaintenanceView`, `AdminFeedbackListView` (`admin_views.py`).

## Primary API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/accounts/signup/` | Register a new researcher account |
| `POST` | `/api/accounts/login/` | Authenticate user credentials and issue JWT pair |
| `POST` | `/api/accounts/logout/` | Blacklist active refresh token and terminate session |
| `POST` | `/api/accounts/switch/` | Switch active authenticated profile without re-login |
| `POST` | `/api/accounts/token/refresh/` | Rotate access token using valid refresh token |
| `GET` | `/api/accounts/me/` | Retrieve authenticated user profile and permissions |
| `GET` | `/api/accounts/admin/stats/` | System-wide statistics and usage metrics |
| `GET` | `/api/accounts/admin/task-health/` | Celery asynchronous worker health and failure metrics |
| `GET` | `/api/accounts/admin/api-health/` | External API latency and uptime health telemetry |
| `GET/POST` | `/api/accounts/admin/users/` | User directory management and role assignments |
| `GET` | `/api/accounts/admin/audit-logs/` | System security and authentication audit history |
| `GET` | `/api/accounts/admin/feedbacks/` | Aggregated user feedback and quality rating summaries |
