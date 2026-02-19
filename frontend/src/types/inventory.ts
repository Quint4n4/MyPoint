// ─── Stock status & movement type (match backend) ──────────────────

export const STOCK_STATUSES = ['out_of_stock', 'low', 'sufficient'] as const
export type StockStatus = (typeof STOCK_STATUSES)[number]

export const MOVEMENT_TYPES = [
  'initial',
  'purchase',
  'sale',
  'adjustment',
  'transfer_out',
  'transfer_in',
  'return',
  'damage',
  'theft',
  'recount',
] as const
export type MovementType = (typeof MOVEMENT_TYPES)[number]

export const ADJUSTMENT_REASONS = [
  'recount',
  'damage',
  'theft',
  'correction',
  'other',
] as const
export type AdjustmentReason = (typeof ADJUSTMENT_REASONS)[number]

export const TRANSFER_STATUSES = [
  'pending',
  'approved',
  'in_transit',
  'completed',
  'cancelled',
] as const
export type TransferStatus = (typeof TRANSFER_STATUSES)[number]

// ─── Inventory (stock per branch) ──────────────────────────────────

export interface Inventory {
  id: string
  product: string
  product_name: string
  product_sku: string
  branch: string
  branch_name: string
  quantity: string
  reserved_quantity: string
  available_quantity: string
  stock_status: StockStatus
  reorder_point: string | null
  max_quantity: string | null
  warehouse_location: string
  bin_location: string
  last_restock_date: string | null
  last_count_date: string | null
  notes: string
  created_at: string
  updated_at: string
}

export interface InitialStockPayload {
  product_id: string
  branch_id: string
  quantity: string | number
  unit_cost?: string | number | null
  batch_number?: string
  expiry_date?: string | null
}

export interface AdjustmentPayload {
  new_quantity?: string | number | null
  difference?: string | number | null
  reason: AdjustmentReason
  notes?: string
}

// ─── Inventory movements ──────────────────────────────────────────

export interface InventoryMovement {
  id: string
  product: string
  product_name: string
  branch: string
  branch_name: string
  movement_type: MovementType
  quantity: string
  quantity_before: string
  quantity_after: string
  unit_cost: string | null
  total_cost: string | null
  reference_type: string
  reference_id: string | null
  reason: string
  notes: string
  batch_number: string
  expiry_date: string | null
  serial_number: string
  created_by: string | null
  created_by_name: string | null
  created_at: string
}

// ─── Transfers ─────────────────────────────────────────────────────

export interface TransferItem {
  id: string
  product: string
  product_name: string
  product_sku: string
  quantity_requested: string
  quantity_shipped: string | null
  quantity_received: string | null
  unit_cost: string | null
  total_cost: string | null
  batch_number: string
  expiry_date: string | null
  notes: string
}

export interface TransferList {
  id: string
  transfer_number: string
  status: TransferStatus
  from_branch: string
  from_branch_name: string
  to_branch: string
  to_branch_name: string
  total_items: number
  total_cost: string
  requested_by_name: string | null
  created_at: string
}

export interface TransferDetail extends TransferList {
  approved_date: string | null
  shipped_date: string | null
  received_date: string | null
  reason: string
  notes: string
  items: TransferItem[]
  requested_by: string | null
  approved_by: string | null
  shipped_by: string | null
  received_by: string | null
  updated_at: string
}

export interface TransferCreateItem {
  product_id: string
  quantity: string | number
  unit_cost?: string | number | null
}

export interface TransferCreatePayload {
  from_branch_id: string
  to_branch_id: string
  reason?: string
  notes?: string
  items: TransferCreateItem[]
}

export interface TransferReceiveItem {
  transfer_item_id: string
  quantity_received: string | number
}

export interface TransferReceivePayload {
  items: TransferReceiveItem[]
  notes?: string
}
