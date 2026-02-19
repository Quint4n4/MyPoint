export interface UserListRoleSummary {
  id: string;
  name: string;
  display_name: string;
}

export interface UserListItem {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  is_active: boolean;
  email_verified: boolean;
  last_login_at: string | null;
  created_at: string;
  roles: UserListRoleSummary[];
}

