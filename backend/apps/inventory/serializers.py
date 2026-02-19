from rest_framework import serializers

from .models import (
    Inventory,
    InventoryMovement,
    Transfer,
    TransferItem,
    TransferStatus,
)


# ── Inventory Serializers ─────────────────────────────────────────

class InventorySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    available_quantity = serializers.DecimalField(
        max_digits=12, decimal_places=3, read_only=True
    )
    stock_status = serializers.CharField(read_only=True)

    class Meta:
        model = Inventory
        fields = [
            'id', 'product', 'product_name', 'product_sku',
            'branch', 'branch_name',
            'quantity', 'reserved_quantity', 'available_quantity',
            'stock_status', 'reorder_point', 'max_quantity',
            'warehouse_location', 'bin_location',
            'last_restock_date', 'last_count_date', 'notes',
            'created_at', 'updated_at',
        ]


class InitialStockSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()
    branch_id = serializers.UUIDField()
    quantity = serializers.DecimalField(max_digits=12, decimal_places=3, min_value=0)
    unit_cost = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, allow_null=True
    )
    batch_number = serializers.CharField(required=False, allow_blank=True, default='')
    expiry_date = serializers.DateField(required=False, allow_null=True, default=None)


class AdjustmentSerializer(serializers.Serializer):
    REASON_CHOICES = [
        ('recount', 'Physical Recount'),
        ('damage', 'Damage'),
        ('theft', 'Theft'),
        ('correction', 'Correction'),
        ('other', 'Other'),
    ]

    new_quantity = serializers.DecimalField(
        max_digits=12, decimal_places=3, required=False, allow_null=True
    )
    difference = serializers.DecimalField(
        max_digits=12, decimal_places=3, required=False, allow_null=True
    )
    reason = serializers.ChoiceField(choices=REASON_CHOICES)
    notes = serializers.CharField(required=False, allow_blank=True, default='')

    def validate(self, data):
        if data.get('new_quantity') is None and data.get('difference') is None:
            raise serializers.ValidationError(
                'Either new_quantity or difference must be provided.'
            )
        return data


# ── Movement Serializers ──────────────────────────────────────────

class InventoryMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = InventoryMovement
        fields = [
            'id', 'product', 'product_name', 'branch', 'branch_name',
            'movement_type', 'quantity',
            'quantity_before', 'quantity_after',
            'unit_cost', 'total_cost',
            'reference_type', 'reference_id',
            'reason', 'notes',
            'batch_number', 'expiry_date', 'serial_number',
            'created_by', 'created_by_name', 'created_at',
        ]

    def get_created_by_name(self, obj):
        if obj.created_by:
            return f'{obj.created_by.first_name} {obj.created_by.last_name}'
        return None


# ── Transfer Serializers ──────────────────────────────────────────

class TransferItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = TransferItem
        fields = [
            'id', 'product', 'product_name', 'product_sku',
            'quantity_requested', 'quantity_shipped', 'quantity_received',
            'unit_cost', 'total_cost',
            'batch_number', 'expiry_date', 'notes',
        ]


class TransferListSerializer(serializers.ModelSerializer):
    from_branch_name = serializers.CharField(
        source='from_branch.name', read_only=True
    )
    to_branch_name = serializers.CharField(
        source='to_branch.name', read_only=True
    )
    requested_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Transfer
        fields = [
            'id', 'transfer_number', 'status',
            'from_branch', 'from_branch_name',
            'to_branch', 'to_branch_name',
            'total_items', 'total_cost',
            'requested_by_name', 'created_at',
        ]

    def get_requested_by_name(self, obj):
        if obj.requested_by:
            return f'{obj.requested_by.first_name} {obj.requested_by.last_name}'
        return None


class TransferDetailSerializer(serializers.ModelSerializer):
    from_branch_name = serializers.CharField(
        source='from_branch.name', read_only=True
    )
    to_branch_name = serializers.CharField(
        source='to_branch.name', read_only=True
    )
    items = TransferItemSerializer(many=True, read_only=True)

    class Meta:
        model = Transfer
        fields = [
            'id', 'transfer_number', 'status',
            'from_branch', 'from_branch_name',
            'to_branch', 'to_branch_name',
            'approved_date', 'shipped_date', 'received_date',
            'total_items', 'total_cost',
            'reason', 'notes', 'items',
            'requested_by', 'approved_by', 'shipped_by', 'received_by',
            'created_at', 'updated_at',
        ]


class TransferItemInput(serializers.Serializer):
    product_id = serializers.UUIDField()
    quantity = serializers.DecimalField(
        max_digits=12, decimal_places=3, min_value=0.001
    )
    unit_cost = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, allow_null=True
    )


class TransferCreateSerializer(serializers.Serializer):
    from_branch_id = serializers.UUIDField()
    to_branch_id = serializers.UUIDField()
    reason = serializers.CharField(required=False, allow_blank=True, default='')
    notes = serializers.CharField(required=False, allow_blank=True, default='')
    items = TransferItemInput(many=True, min_length=1)

    def validate(self, data):
        if data['from_branch_id'] == data['to_branch_id']:
            raise serializers.ValidationError(
                'Origin and destination branch must be different.'
            )
        return data


class TransferReceiveItemInput(serializers.Serializer):
    transfer_item_id = serializers.UUIDField()
    quantity_received = serializers.DecimalField(
        max_digits=12, decimal_places=3, min_value=0
    )


class TransferReceiveSerializer(serializers.Serializer):
    items = TransferReceiveItemInput(many=True, min_length=1)
    notes = serializers.CharField(required=False, allow_blank=True, default='')
