from django.contrib import admin

from .models import Inventory, InventoryMovement, Transfer, TransferItem


@admin.register(Inventory)
class InventoryAdmin(admin.ModelAdmin):
    list_display = ('product', 'branch', 'quantity', 'reserved_quantity', 'stock_status')
    list_filter = ('branch',)
    search_fields = ('product__name', 'product__sku')
    readonly_fields = ('id', 'created_at', 'updated_at')


@admin.register(InventoryMovement)
class InventoryMovementAdmin(admin.ModelAdmin):
    list_display = (
        'product', 'branch', 'movement_type', 'quantity',
        'quantity_before', 'quantity_after', 'created_at',
    )
    list_filter = ('movement_type', 'branch')
    search_fields = ('product__name',)
    readonly_fields = ('id', 'created_at')


class TransferItemInline(admin.TabularInline):
    model = TransferItem
    extra = 0
    readonly_fields = ('id',)


@admin.register(Transfer)
class TransferAdmin(admin.ModelAdmin):
    list_display = (
        'transfer_number', 'from_branch', 'to_branch',
        'status', 'total_items', 'created_at',
    )
    list_filter = ('status',)
    search_fields = ('transfer_number',)
    readonly_fields = ('id', 'created_at', 'updated_at')
    inlines = [TransferItemInline]
