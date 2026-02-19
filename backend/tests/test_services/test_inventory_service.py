import pytest
from decimal import Decimal

from apps.inventory.models import Inventory, InventoryMovement, MovementType, TransferStatus
from apps.inventory.services import InventoryService, TransferService
from tests.factories import (
    BranchFactory,
    InventoryFactory,
    ProductFactory,
    TenantFactory,
    TransferFactory,
    TransferItemFactory,
    UserFactory,
)


@pytest.mark.django_db
class TestInventoryServiceInitialStock:
    def test_load_initial_stock(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        inv = InventoryService.load_initial_stock(
            tenant=tenant, product=product, branch=branch,
            quantity=Decimal('100'),
        )
        assert inv.quantity == Decimal('100')
        assert InventoryMovement.objects.filter(
            product=product, branch=branch, movement_type=MovementType.INITIAL
        ).exists()

    def test_cannot_load_initial_twice(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        InventoryService.load_initial_stock(
            tenant=tenant, product=product, branch=branch,
            quantity=Decimal('100'),
        )
        with pytest.raises(ValueError, match='already been loaded'):
            InventoryService.load_initial_stock(
                tenant=tenant, product=product, branch=branch,
                quantity=Decimal('50'),
            )

    def test_initial_stock_with_cost(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        InventoryService.load_initial_stock(
            tenant=tenant, product=product, branch=branch,
            quantity=Decimal('10'), unit_cost=Decimal('25.00'),
        )
        movement = InventoryMovement.objects.get(
            product=product, movement_type=MovementType.INITIAL
        )
        assert movement.unit_cost == Decimal('25.00')
        assert movement.total_cost == Decimal('250.00')


@pytest.mark.django_db
class TestInventoryServiceAdjustment:
    def test_adjust_with_new_quantity(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=branch, quantity=100)

        inv = InventoryService.adjust_stock(
            tenant=tenant, product=product, branch=branch,
            new_quantity=Decimal('85'), reason='recount',
        )
        assert inv.quantity == Decimal('85')

    def test_adjust_with_difference(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=branch, quantity=100)

        inv = InventoryService.adjust_stock(
            tenant=tenant, product=product, branch=branch,
            difference=Decimal('-5'), reason='damage',
        )
        assert inv.quantity == Decimal('95')

    def test_adjustment_creates_movement(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=branch, quantity=100)

        InventoryService.adjust_stock(
            tenant=tenant, product=product, branch=branch,
            new_quantity=Decimal('90'), reason='recount',
        )
        movement = InventoryMovement.objects.filter(
            product=product, movement_type=MovementType.ADJUSTMENT
        ).first()
        assert movement is not None
        assert movement.quantity_before == 100
        assert movement.quantity_after == 90


@pytest.mark.django_db
class TestInventoryServiceSaleReturn:
    def test_record_sale(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=branch, quantity=50)

        inv = InventoryService.record_sale(
            tenant=tenant, product=product, branch=branch, quantity=Decimal('3'),
        )
        assert inv.quantity == Decimal('47')

    def test_record_return(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=branch, quantity=47)

        inv = InventoryService.record_return(
            tenant=tenant, product=product, branch=branch, quantity=Decimal('3'),
        )
        assert inv.quantity == Decimal('50')


@pytest.mark.django_db
class TestTransferService:
    def _setup(self):
        tenant = TenantFactory()
        b1 = BranchFactory(tenant=tenant)
        b2 = BranchFactory(tenant=tenant)
        user = UserFactory(tenant=tenant)
        p1 = ProductFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=p1, branch=b1, quantity=100)
        InventoryFactory(tenant=tenant, product=p1, branch=b2, quantity=0)
        return tenant, b1, b2, user, p1

    def test_create_transfer(self):
        tenant, b1, b2, user, p1 = self._setup()

        transfer = TransferService.create_transfer(
            tenant=tenant,
            from_branch_id=b1.id,
            to_branch_id=b2.id,
            items_data=[{'product_id': p1.id, 'quantity': Decimal('20')}],
            user=user,
            reason='Restock branch 2',
        )
        assert transfer.status == 'pending'
        assert transfer.items.count() == 1
        assert transfer.total_items == 1

    def test_approve_transfer(self):
        tenant, b1, b2, user, p1 = self._setup()
        transfer = TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': p1.id, 'quantity': Decimal('20')}],
            user=user,
        )
        transfer = TransferService.approve_transfer(transfer, user)
        assert transfer.status == 'approved'
        assert transfer.approved_by == user

    def test_ship_transfer(self):
        tenant, b1, b2, user, p1 = self._setup()
        transfer = TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': p1.id, 'quantity': Decimal('20')}],
            user=user,
        )
        transfer = TransferService.approve_transfer(transfer, user)
        transfer = TransferService.ship_transfer(transfer, user)
        assert transfer.status == 'in_transit'

    def test_complete_transfer(self):
        tenant, b1, b2, user, p1 = self._setup()
        transfer = TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': p1.id, 'quantity': Decimal('20')}],
            user=user,
        )
        transfer = TransferService.approve_transfer(transfer, user)
        transfer = TransferService.ship_transfer(transfer, user)

        item = transfer.items.first()
        transfer = TransferService.complete_transfer(
            transfer=transfer,
            received_items=[{
                'transfer_item_id': item.id,
                'quantity_received': Decimal('20'),
            }],
            user=user,
        )
        assert transfer.status == 'completed'

        inv_from = Inventory.objects.get(product=p1, branch=b1)
        inv_to = Inventory.objects.get(product=p1, branch=b2)
        assert inv_from.quantity == Decimal('80')
        assert inv_to.quantity == Decimal('20')

    def test_complete_transfer_partial_receive(self):
        tenant, b1, b2, user, p1 = self._setup()
        transfer = TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': p1.id, 'quantity': Decimal('20')}],
            user=user,
        )
        transfer = TransferService.approve_transfer(transfer, user)
        transfer = TransferService.ship_transfer(transfer, user)

        item = transfer.items.first()
        transfer = TransferService.complete_transfer(
            transfer=transfer,
            received_items=[{
                'transfer_item_id': item.id,
                'quantity_received': Decimal('18'),
            }],
            user=user,
        )

        inv_from = Inventory.objects.get(product=p1, branch=b1)
        inv_to = Inventory.objects.get(product=p1, branch=b2)
        # Origin deducts shipped (20), destination receives 18
        assert inv_from.quantity == Decimal('80')
        assert inv_to.quantity == Decimal('18')

    def test_cancel_transfer(self):
        tenant, b1, b2, user, p1 = self._setup()
        transfer = TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': p1.id, 'quantity': Decimal('20')}],
            user=user,
        )
        transfer = TransferService.cancel_transfer(transfer, user)
        assert transfer.status == 'cancelled'

        # Inventory unchanged
        inv_from = Inventory.objects.get(product=p1, branch=b1)
        assert inv_from.quantity == Decimal('100')

    def test_cannot_approve_cancelled(self):
        tenant, b1, b2, user, p1 = self._setup()
        transfer = TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': p1.id, 'quantity': Decimal('20')}],
            user=user,
        )
        TransferService.cancel_transfer(transfer, user)
        with pytest.raises(ValueError):
            TransferService.approve_transfer(transfer, user)

    def test_cannot_complete_pending(self):
        tenant, b1, b2, user, p1 = self._setup()
        transfer = TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': p1.id, 'quantity': Decimal('20')}],
            user=user,
        )
        item = transfer.items.first()
        with pytest.raises(ValueError):
            TransferService.complete_transfer(
                transfer=transfer,
                received_items=[{
                    'transfer_item_id': item.id,
                    'quantity_received': Decimal('20'),
                }],
                user=user,
            )
