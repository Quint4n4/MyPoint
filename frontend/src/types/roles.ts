export interface Permission {
  id: string;
  name: string;
  category: string;
  display_name: string;
  description: string | null;
  risk_level: string;
}

export interface RoleListItem {
  id: string;
  name: string;
  display_name: string;
  description: string | null;
  hierarchy_level: number;
  is_system_role: boolean;
}

export interface RoleDetail extends RoleListItem {
  permissions: Permission[];
}

