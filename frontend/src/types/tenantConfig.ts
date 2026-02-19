export interface TenantConfiguration {
  business_type: string;
  business_industry: string;

  enable_inventory: boolean;
  enable_customers: boolean;
  enable_appointments: boolean;
  enable_recipes: boolean;
  enable_serial_numbers: boolean;
  enable_expiry_dates: boolean;
  enable_batch_tracking: boolean;
  enable_multi_currency: boolean;

  default_tax_rate: string;
  tax_included_in_price: boolean;

  ticket_header: string;
  ticket_footer: string;
  print_ticket_automatically: boolean;

  currency: string;
  date_format: string;
  time_format: string;

  low_stock_threshold: number;
  enable_negative_inventory: boolean;

  custom_settings: Record<string, unknown>;

  created_at: string;
  updated_at: string;
}

