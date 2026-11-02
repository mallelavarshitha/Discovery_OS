export interface UserSummary {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
}

export type GroupRole = "ADMIN" | "LEAD" | "CONTRIBUTOR" | "VIEWER";
export type GroupMemberStatus = "ACTIVE" | "INVITED" | "DECLINED";

export interface GroupMembership {
  id: string;
  user: number | null;
  user_details?: UserSummary;
  invited_email?: string;
  role: GroupRole;
  role_display: string;
  status: GroupMemberStatus;
  status_display: string;
  invited_by_username?: string;
  joined_at: string;
  updated_at: string;
}

export interface ResearchGroup {
  id: string;
  name: string;
  slug: string;
  institution: string;
  department: string;
  description: string;
  research_domains: string[];
  created_by: number;
  created_by_details?: UserSummary;
  member_count: number;
  project_count: number;
  current_user_role: GroupRole | null;
  memberships: GroupMembership[];
  created_at: string;
  updated_at: string;
}

export interface CreateGroupPayload {
  name: string;
  institution?: string;
  department?: string;
  description?: string;
  research_domains?: string[];
}

export interface InviteMemberPayload {
  identifier: string;
  role: GroupRole;
}
