// ─── Enums (match backend) ─────────────────────────────────────────

export const PRODUCT_TYPES = ['physical', 'service', 'digital'] as const
export type ProductType = (typeof PRODUCT_TYPES)[number]

export const UNIT_OF_MEASURE = [
  'unit',
  'kg',
  'g',
  'liter',
  'ml',
  'meter',
  'cm',
  'hour',
  'service',
] as const
export type UnitOfMeasure = (typeof UNIT_OF_MEASURE)[number]

// ─── Categories ───────────────────────────────────────────────────

export interface ProductCategory {
  id: string
  parent: string | null
  name: string
  slug: string
  description: string
  display_order: number
  icon: string
  color: string
  image_url: string
  is_active: boolean
  children_count?: number
}

export interface CategoryTreeNode {
  id: string
  name: string
  slug: string
  icon: string
  color: string
  display_order: number
  is_active: boolean
  children: CategoryTreeNode[]
}

export interface CategoryCreatePayload {
  name: string
  parent?: string | null
  description?: string
  display_order?: number
  icon?: string
  color?: string
  image_url?: string
}

// ─── Products ──────────────────────────────────────────────────────

export interface ProductList {
  id: string
  sku: string
  barcode: string
  name: string
  product_type: ProductType
  base_price: string
  cost_price: string | null
  is_active: boolean
  is_featured: boolean
  primary_image_url: string
  category: string | null
  category_name: string | null
  requires_inventory: boolean
  unit_of_measure: UnitOfMeasure
}

export interface ProductDetail extends ProductList {
  description: string
  compare_at_price: string | null
  tax_rate: string
  tax_included: boolean
  min_stock_level: number
  max_stock_level: number | null
  reorder_point: number | null
  is_serialized: boolean
  has_expiry_date: boolean
  track_batches: boolean
  images: string[]
  custom_fields: Record<string, unknown>
  branch_prices: BranchProductPrice[]
  created_at: string
  updated_at: string
}

export interface ProductCreatePayload {
  name: string
  sku?: string
  barcode?: string
  description?: string
  category?: string | null
  product_type?: ProductType
  base_price: string | number
  cost_price?: string | number | null
  compare_at_price?: string | number | null
  tax_rate?: string | number
  tax_included?: boolean
  requires_inventory?: boolean
  unit_of_measure?: UnitOfMeasure
  min_stock_level?: number
  max_stock_level?: number | null
  reorder_point?: number | null
  is_serialized?: boolean
  has_expiry_date?: boolean
  track_batches?: boolean
  images?: string[]
  primary_image_url?: string
  is_active?: boolean
  is_featured?: boolean
  custom_fields?: Record<string, unknown>
}

export interface ProductUpdatePayload
  extends Omit<ProductCreatePayload, 'sku'> {}

// ─── Branch product prices ─────────────────────────────────────────

export interface BranchProductPrice {
  id: string
  branch: string
  branch_name: string
  price: string
  cost_price: string | null
  valid_from: string
  valid_until: string | null
  is_active: boolean
}

export interface BranchPriceSetPayload {
  branch: string
  price: string | number
  cost_price?: string | number | null
  valid_until?: string | null
}
