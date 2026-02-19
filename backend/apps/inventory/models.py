import uuid

from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel
from apps.tenants.models import Tenant


# ── Inventory (Stock per branch) ──────────────────────────────────

class Inventory(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(
        Tenant, on_delete=models.CASCADE, related_name='inventory'
    )
    product = models.ForeignKey(
        'products.Product', on_delete=models.CASCADE, related_name='inventory'
    )
    branch = models.ForeignKey(
        'branches.Branch', on_delete=models.CASCADE, related_name='inventory'
    )

    quantity = models.DecimalField(max_digits=12, decimal_places=3, default=0)
    reserved_quantity = models.DecimalField(
        max_digits=12, decimal_places=3, default=0
    )

    warehouse_location = models.CharField(max_length=100, blank=True, default='')
    bin_location = models.CharField(max_length=50, blank=True, default='')

    reorder_point = models.DecimalField(
        max_digits=12, decimal_places=3, null=True, blank=True
    )
    max_quantity = models.DecimalField(
        max_digits=12, decimal_places=3, null=True, blank=True
    )

    last_restock_date = models.DateTimeField(null=True, blank=True)
    last_count_date = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'inventory'
        unique_together = [('product', 'branch')]
        verbose_name_plural = 'inventory'

    def __str__(self):
        return f'{self.product.name} @ {self.branch.name}: {self.quantity}'

    @property
    def available_quantity(self):
        return self.quantity - self.reserved_quantity

    @property
    def stock_status(self):
        if self.quantity <= 0:
            return 'out_of_stock'
        if self.reorder_point and self.quantity <= self.reorder_point:
            return 'low'
        return 'sufficient'


# ── Inventory Movements ───────────────────────────────────────────

class MovementType(models.TextChoices):
    INITIAL = 'initial', 'Initial Load'
    PURCHASE = 'purchase', 'Purchase'
    SALE = 'sale', 'Sale'
    ADJUSTMENT = 'adjustment', 'Adjustment'
    TRANSFER_OUT = 'transfer_out', 'Transfer Out'
    TRANSFER_IN = 'transfer_in', 'Transfer In'
    RETURN = 'return', 'Return'
    DAMAGE = 'damage', 'Damage'
    THEFT = 'theft', 'Theft'
    RECOUNT = 'recount', 'Recount'


class InventoryMovement(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(
        Tenant, on_delete=models.CASCADE, related_name='inventory_movements'
    )
    product = models.ForeignKey(
        'products.Product', on_delete=models.RESTRICT, related_name='movements'
    )
    branch = models.ForeignKey(
        'branches.Branch', on_delete=models.RESTRICT, related_name='inventory_movements'
    )

    movement_type = models.CharField(
        max_length=20, choices=MovementType.choices
    )

    quantity = models.DecimalField(max_digits=12, decimal_places=3)
    quantity_before = models.DecimalField(max_digits=12, decimal_places=3)
    quantity_after = models.DecimalField(max_digits=12, decimal_places=3)

    unit_cost = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )
    total_cost = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )

    reference_type = models.CharField(max_length=50, blank=True, default='')
    reference_id = models.UUIDField(null=True, blank=True)

    reason = models.CharField(max_length=255, blank=True, default='')
    notes = models.TextField(blank=True, default='')

    batch_number = models.CharField(max_length=50, blank=True, default='')
    expiry_date = models.DateField(null=True, blank=True)
    serial_number = models.CharField(max_length=100, blank=True, default='')

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='inventory_movements',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'inventory_movements'
        ordering = ['-created_at']

    def __str__(self):
        return (
            f'{self.movement_type}: {self.quantity} '
            f'{self.product.name} @ {self.branch.name}'
        )


# ── Transfers ─────────────────────────────────────────────────────

class TransferStatus(models.TextChoices):
    PENDING = 'pending', 'Pending'
    APPROVED = 'approved', 'Approved'
    IN_TRANSIT = 'in_transit', 'In Transit'
    COMPLETED = 'completed', 'Completed'
    CANCELLED = 'cancelled', 'Cancelled'


class Transfer(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(
        Tenant, on_delete=models.CASCADE, related_name='transfers'
    )

    transfer_number = models.CharField(max_length=50)

    from_branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.RESTRICT,
        related_name='transfers_out',
    )
    to_branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.RESTRICT,
        related_name='transfers_in',
    )

    status = models.CharField(
        max_length=20,
        choices=TransferStatus.choices,
        default=TransferStatus.PENDING,
    )

    approved_date = models.DateTimeField(null=True, blank=True)
    shipped_date = models.DateTimeField(null=True, blank=True)
    received_date = models.DateTimeField(null=True, blank=True)

    total_items = models.IntegerField(default=0)
    total_cost = models.DecimalField(
        max_digits=12, decimal_places=2, default=0
    )

    reason = models.TextField(blank=True, default='')
    notes = models.TextField(blank=True, default='')

    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='transfers_requested',
    )
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='transfers_approved',
    )
    shipped_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='transfers_shipped',
    )
    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='transfers_received',
    )

    class Meta:
        db_table = 'transfers'
        unique_together = [('tenant', 'transfer_number')]
        ordering = ['-created_at']

    def __str__(self):
        return (
            f'{self.transfer_number}: '
            f'{self.from_branch.name} → {self.to_branch.name} '
            f'({self.status})'
        )

    @staticmethod
    def generate_number(tenant):
        from django.utils import timezone
        now = timezone.now()
        prefix = f'TRF-{now.year}{now.month:02d}'
        last = (
            Transfer.objects.filter(
                tenant=tenant, transfer_number__startswith=prefix
            )
            .order_by('-transfer_number')
            .first()
        )
        if last:
            seq = int(last.transfer_number.split('-')[-1]) + 1
        else:
            seq = 1
        return f'{prefix}-{seq:04d}'


class TransferItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    transfer = models.ForeignKey(
        Transfer, on_delete=models.CASCADE, related_name='items'
    )
    product = models.ForeignKey(
        'products.Product', on_delete=models.RESTRICT, related_name='transfer_items'
    )

    quantity_requested = models.DecimalField(max_digits=12, decimal_places=3)
    quantity_shipped = models.DecimalField(
        max_digits=12, decimal_places=3, null=True, blank=True
    )
    quantity_received = models.DecimalField(
        max_digits=12, decimal_places=3, null=True, blank=True
    )

    unit_cost = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )
    total_cost = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )

    batch_number = models.CharField(max_length=50, blank=True, default='')
    expiry_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'transfer_items'

    def __str__(self):
        return f'{self.product.name}: {self.quantity_requested}'
