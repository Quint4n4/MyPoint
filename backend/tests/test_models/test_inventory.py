import pytest
from decimal import Decimal

from apps.inventory.models import Inventory, Transfer, TransferStatus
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
class TestInventoryModel:
    def test_create_inventory(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        inv = InventoryFactory(
            tenant=tenant, product=product, branch=branch, quantity=50
        )
        assert inv.quantity == 50
        assert inv.reserved_quantity == 0

    def test_available_quantity(self):
        inv = InventoryFactory(quantity=100, reserved_quantity=20)
        assert inv.available_quantity == 80

    def test_stock_status_sufficient(self):
        inv = InventoryFactory(quantity=50, reorder_point=Decimal('10'))
        assert inv.stock_status == 'sufficient'

    def test_stock_status_low(self):
        inv = InventoryFactory(quantity=5, reorder_point=Decimal('10'))
        assert inv.stock_status == 'low'

    def test_stock_status_out_of_stock(self):
        inv = InventoryFactory(quantity=0)
        assert inv.stock_status == 'out_of_stock'

    def test_inventory_str(self):
        inv = InventoryFactory()
        assert inv.product.name in str(inv)
        assert inv.branch.name in str(inv)

    def test_unique_product_branch(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=branch)
        with pytest.raises(Exception):
            InventoryFactory(tenant=tenant, product=product, branch=branch)


@pytest.mark.django_db
class TestTransferModel:
    def test_create_transfer(self):
        tenant = TenantFactory()
        b1 = BranchFactory(tenant=tenant)
        b2 = BranchFactory(tenant=tenant)
        user = UserFactory(tenant=tenant)
        transfer = TransferFactory(
            tenant=tenant, from_branch=b1, to_branch=b2, requested_by=user
        )
        assert transfer.status == 'pending'
        assert transfer.from_branch == b1
        assert transfer.to_branch == b2

    def test_transfer_str(self):
        transfer = TransferFactory()
        assert transfer.from_branch.name in str(transfer)
        assert '→' in str(transfer)

    def test_generate_number(self):
        tenant = TenantFactory()
        num = Transfer.generate_number(tenant)
        assert num.startswith('TRF-')

    def test_transfer_item(self):
        item = TransferItemFactory(quantity_requested=25)
        assert item.quantity_requested == 25
        assert item.product.name in str(item)
