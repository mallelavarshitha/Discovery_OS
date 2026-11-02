# DiscoveryOS Groups App (`backend/groups/`)

The **Groups** application provides multi-researcher lab team workspaces, institutional department organization, and collaborative project sharing in DiscoveryOS. It enables Principal Investigators (PIs) and laboratory managers to form research groups, invite team members with distinct permission tiers (`Group Admin / PI`, `Lead Researcher`, `Contributor / Analyst`, `Viewer / Reviewer`), and selectively share discovery initiatives across lab members.

## Key Models
- **`ResearchGroup`** (`models.py`): Collaborative entity containing name, institution, department, research domain keywords, slug, and creator reference.
- **`GroupMembership`** (`models.py`): Relational mapping linking individual users to research groups, capturing membership roles (`ADMIN`, `LEAD`, `CONTRIBUTOR`, `VIEWER`), invitation status (`ACTIVE`, `PENDING`), and join timestamps.

## Main Services & Views
- **`ResearchGroupViewSet`** (`views.py`): Full CRUD ViewSet with permission controls (`IsGroupMemberOrAdmin`) allowing members to list and view group workspaces, and group administrators to modify settings and membership.
- **Member Management Actions**: Handlers for member invitations (`invite_member`), member dismissal (`remove_member`), tier promotion (`update_role`), and shared project discovery (`group_projects`).

## Primary API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/groups/` | List research groups accessible to the authenticated user |
| `POST` | `/api/groups/` | Create a new research group / laboratory team |
| `GET` | `/api/groups/<id>/` | Retrieve group details, active members, and domains |
| `PATCH/PUT`| `/api/groups/<id>/` | Update group information and department metadata |
| `DELETE` | `/api/groups/<id>/` | Dissolve research group and unbind shared projects |
| `POST` | `/api/groups/<id>/invite_member/` | Invite a collaborator with specified role tier |
| `POST` | `/api/groups/<id>/remove_member/` | Revoke a user's membership from the group |
| `POST` | `/api/groups/<id>/update_role/` | Change a member's role permission tier |
| `GET` | `/api/groups/<id>/group_projects/`| List all projects shared with this laboratory team |
