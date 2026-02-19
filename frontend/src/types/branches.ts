export interface Branch {
  id: string;
  name: string;
  code: string;
  email: string | null;
  phone: string | null;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  currency: string | null;
  is_active: boolean;
  is_main: boolean;
  settings: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

