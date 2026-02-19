from decimal import Decimal

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from apps.branches.models import Branch
from apps.products.models import Product

from .models import (
    Inventory,
    InventoryMovement,
    MovementType,
    Transfer,
    TransferItem,
    TransferStatus,
)


class InventoryService:
    @staticmethod
    def get_or_create_inventory(tenant, product, branch):
        inv, _ = Inventory.objects.get_or_create(
            product=product,
            branch=branch,
            defaults={'tenant': tenant},
        )
        return inv

    @staticmethod
    @transaction.atomic
    def load_initial_stock(
        tenant, product, branch, quantity, user=None,
        unit_cost=None, batch_number='', expiry_date=None,
    ):
        inv = InventoryService.get_or_create_inventory(tenant, product, branch)

        # Check if initial load already done
        has_initial = InventoryMovement.objects.filter(
            product=product, branch=branch, movement_type=MovementType.INITIAL
        ).exists()
        if has_initial:
            raise ValueError(
                'Initial stock has already been loaded for this product/branch.'
            )

        quantity_before = inv.quantity
        inv.quantity = quantity
        inv.last_restock_date = timezone.now()
        inv.save(update_fields=['quantity', 'last_restock_date', 'updated_at'])

        InventoryMovement.objects.create(
            tenant=tenant,
            product=product,
            branch=branch,
            movement_type=MovementType.INITIAL,
            quantity=quantity,
            quantity_before=quantity_before,
            quantity_after=inv.quantity,
            unit_cost=unit_cost,
            total_cost=(unit_cost * quantity) if unit_cost else None,
            reason='Initial stock load',
            batch_number=batch_number,
            expiry_date=expiry_date,
            created_by=user,
        )
        return inv

    @staticmethod
    @transaction.atomic
    def adjust_stock(
        tenant, product, branch, new_quantity=None, difference=None,
        reason='', notes='', user=None,
    ):
        inv = InventoryService.get_or_create_inventory(tenant, product, branch)
        quantity_before = inv.quantity

        if new_quantity is not None:
            inv.quantity = new_quantity
            diff = new_quantity - quantity_before
        elif difference is not None:
            inv.quantity += difference
            diff = difference
        else:
            raise ValueError('Either new_quantity or difference must be provided.')

        inv.last_count_date = timezone.now()
        inv.save(update_fields=['quantity', 'last_count_date', 'updated_at'])

        InventoryMovement.objects.create(
            tenant=tenant,
            product=product,
            branch=branch,
            movement_type=MovementType.ADJUSTMENT,
            quantity=diff,
            quantity_before=quantity_before,
            quantity_after=inv.quantity,
            reason=reason,
            notes=notes,
            created_by=user,
        )
        return inv

    @staticmethod
    @transaction.atomic
    def record_sale(tenant, product, branch, quantity, user=None, reference_id=None):
        inv = InventoryService.get_or_create_inventory(tenant, product, branch)
        quantity_before = inv.quantity
        inv.quantity -= quantity
        inv.save(update_fields=['quantity', 'updated_at'])

        InventoryMovement.objects.create(
            tenant=tenant,
            product=product,
            branch=branch,
            movement_type=MovementType.SALE,
            quantity=-quantity,
            quantity_before=quantity_before,
            quantity_after=inv.quantity,
            reference_type='sale',
            reference_id=reference_id,
            created_by=user,
        )
        return inv

    @staticmethod
    @transaction.atomic
    def record_return(tenant, product, branch, quantity, user=None, reference_id=None):
        inv = InventoryService.get_or_create_inventory(tenant, product, branch)
        quantity_before = inv.quantity
        inv.quantity += quantity
        inv.save(update_fields=['quantity', 'updated_at'])

        InventoryMovement.objects.create(
            tenant=tenant,
            product=product,
            branch=branch,
            movement_type=MovementType.RETURN,
            quantity=quantity,
            quantity_before=quantity_before,
            quantity_after=inv.quantity,
            reference_type='sale',
            reference_id=reference_id,
            created_by=user,
        )
        return inv

    @staticmethod
    def get_movements(tenant, product_id=None, branch_id=None, movement_type=None):
        qs = InventoryMovement.objects.filter(tenant=tenant)
        if product_id:
            qs = qs.filter(product_id=product_id)
        if branch_id:
            qs = qs.filter(branch_id=branch_id)
        if movement_type:
            qs = qs.filter(movement_type=movement_type)
        return qs.select_related('product', 'branch', 'created_by')

    @staticmethod
    def get_low_stock(tenant, branch_id=None):
        qs = Inventory.objects.filter(
            tenant=tenant,
            reorder_point__isnull=False,
            quantity__lte=F('reorder_point'),
        )
        if branch_id:
            qs = qs.filter(branch_id=branch_id)
        return qs.select_related('product', 'branch')


class TransferService:
    @staticmethod
    @transaction.atomic
    def create_transfer(tenant, from_branch_id, to_branch_id, items_data, user=None,
                        reason='', notes=''):
        from_branch = Branch.objects.get(id=from_branch_id)
        to_branch = Branch.objects.get(id=to_branch_id)

        transfer = Transfer.objects.create(
            tenant=tenant,
            transfer_number=Transfer.generate_number(tenant),
            from_branch=from_branch,
            to_branch=to_branch,
            status=TransferStatus.PENDING,
            reason=reason,
            notes=notes,
            requested_by=user,
            total_items=len(items_data),
        )

        total_cost = Decimal('0')
        for item_data in items_data:
            product = Product.objects.get(id=item_data['product_id'])
            cost = item_data.get('unit_cost') or product.cost_price
            item_total = (cost * item_data['quantity']) if cost else None

            TransferItem.objects.create(
                transfer=transfer,
                product=product,
                quantity_requested=item_data['quantity'],
                unit_cost=cost,
                total_cost=item_total,
            )
            if item_total:
                total_cost += item_total

        transfer.total_cost = total_cost
        transfer.save(update_fields=['total_cost'])
        return transfer

    @staticmethod
    @transaction.atomic
    def approve_transfer(transfer, user):
        if transfer.status != TransferStatus.PENDING:
            raise ValueError('Only pending transfers can be approved.')
        transfer.status = TransferStatus.APPROVED
        transfer.approved_by = user
        transfer.approved_date = timezone.now()
        transfer.save(update_fields=['status', 'approved_by', 'approved_date', 'updated_at'])
        return transfer

    @staticmethod
    @transaction.atomic
    def ship_transfer(transfer, user):
        if transfer.status != TransferStatus.APPROVED:
            raise ValueError('Only approved transfers can be shipped.')
        transfer.status = TransferStatus.IN_TRANSIT
        transfer.shipped_by = user
        transfer.shipped_date = timezone.now()
        transfer.save(update_fields=['status', 'shipped_by', 'shipped_date', 'updated_at'])
        return transfer

    @staticmethod
    @transaction.atomic
    def complete_transfer(transfer, received_items, user, notes=''):
        if transfer.status != TransferStatus.IN_TRANSIT:
            raise ValueError('Only in-transit transfers can be completed.')

        for item_input in received_items:
            item = TransferItem.objects.get(
                id=item_input['transfer_item_id'], transfer=transfer
            )
            qty_received = item_input['quantity_received']
            qty_shipped = item.quantity_shipped or item.quantity_requested

            item.quantity_received = qty_received
            item.save(update_fields=['quantity_received'])

            # Deduct from origin
            inv_from = InventoryService.get_or_create_inventory(
                transfer.tenant, item.product, transfer.from_branch
            )
            qty_before_from = inv_from.quantity
            inv_from.quantity -= qty_shipped
            inv_from.save(update_fields=['quantity', 'updated_at'])

            InventoryMovement.objects.create(
                tenant=transfer.tenant,
                product=item.product,
                branch=transfer.from_branch,
                movement_type=MovementType.TRANSFER_OUT,
                quantity=-qty_shipped,
                quantity_before=qty_before_from,
                quantity_after=inv_from.quantity,
                reference_type='transfer',
                reference_id=transfer.id,
                created_by=user,
            )

            # Add to destination
            inv_to = InventoryService.get_or_create_inventory(
                transfer.tenant, item.product, transfer.to_branch
            )
            qty_before_to = inv_to.quantity
            inv_to.quantity += qty_received
            inv_to.save(update_fields=['quantity', 'updated_at'])

            InventoryMovement.objects.create(
                tenant=transfer.tenant,
                product=item.product,
                branch=transfer.to_branch,
                movement_type=MovementType.TRANSFER_IN,
                quantity=qty_received,
                quantity_before=qty_before_to,
                quantity_after=inv_to.quantity,
                reference_type='transfer',
                reference_id=transfer.id,
                created_by=user,
            )

        transfer.status = TransferStatus.COMPLETED
        transfer.received_by = user
        transfer.received_date = timezone.now()
        if notes:
            transfer.notes = (transfer.notes + '\n' + notes).strip()
        transfer.save(update_fields=[
            'status', 'received_by', 'received_date', 'notes', 'updated_at'
        ])
        return transfer

    @staticmethod
    @transaction.atomic
    def cancel_transfer(transfer, user):
        if transfer.status in (TransferStatus.COMPLETED, TransferStatus.CANCELLED):
            raise ValueError('Cannot cancel a completed or already cancelled transfer.')
        transfer.status = TransferStatus.CANCELLED
        transfer.save(update_fields=['status', 'updated_at'])
        return transfer
