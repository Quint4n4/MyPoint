export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  tenant_id?: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  tokens: AuthTokens;
  user: User;
  tenant?: Tenant;
}

export interface RegisterResponse {
  message: string;
  tokens: AuthTokens;
  user: User;
  tenant: Tenant;
}

export interface UserSession {
  id: string;
  ip_address: string | null;
  user_agent: string;
  created_at: string;
  is_active: boolean;
}
