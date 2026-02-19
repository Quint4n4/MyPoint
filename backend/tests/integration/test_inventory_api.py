import pytest
from decimal import Decimal
from django.urls import reverse
from rest_framework import status

from apps.inventory.models import Inventory, InventoryMovement, Transfer
from apps.inventory.services import InventoryService, TransferService
from tests.factories import (
    BranchFactory,
    InventoryFactory,
    ProductFactory,
    TenantFactory,
    UserFactory,
)


@pytest.mark.django_db
@pytest.mark.integration
class TestInventoryStockAPI:
    def test_list_stock(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=branch, quantity=50)

        response = authenticated_client.get(reverse('inventory:inventory-list'))
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1
        assert Decimal(response.data['results'][0]['quantity']) == Decimal('50')

    def test_list_stock_tenant_isolation(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=branch)

        other = TenantFactory()
        InventoryFactory(
            tenant=other,
            product=ProductFactory(tenant=other),
            branch=BranchFactory(tenant=other),
        )

        response = authenticated_client.get(reverse('inventory:inventory-list'))
        assert len(response.data['results']) == 1

    def test_filter_by_branch(self, authenticated_client, tenant):
        b1 = BranchFactory(tenant=tenant)
        b2 = BranchFactory(tenant=tenant)
        p = ProductFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=p, branch=b1, quantity=10)
        p2 = ProductFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=p2, branch=b2, quantity=20)

        response = authenticated_client.get(
            reverse('inventory:inventory-list') + f'?branch={b1.id}'
        )
        assert len(response.data['results']) == 1

    def test_low_stock_endpoint(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        InventoryFactory(
            tenant=tenant, product=product, branch=branch,
            quantity=3, reorder_point=Decimal('10'),
        )

        response = authenticated_client.get(
            reverse('inventory:inventory-low-stock')
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) >= 1


@pytest.mark.django_db
@pytest.mark.integration
class TestInitialStockAPI:
    def test_load_initial_stock(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        response = authenticated_client.post(
            reverse('inventory:initial-stock'),
            {
                'product_id': str(product.id),
                'branch_id': str(branch.id),
                'quantity': '100.000',
                'unit_cost': '25.00',
            },
            format='json',
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert Decimal(response.data['quantity']) == Decimal('100')

    def test_cannot_load_initial_twice(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        authenticated_client.post(
            reverse('inventory:initial-stock'),
            {
                'product_id': str(product.id),
                'branch_id': str(branch.id),
                'quantity': '100.000',
            },
            format='json',
        )
        response = authenticated_client.post(
            reverse('inventory:initial-stock'),
            {
                'product_id': str(product.id),
                'branch_id': str(branch.id),
                'quantity': '50.000',
            },
            format='json',
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
@pytest.mark.integration
class TestAdjustStockAPI:
    def test_adjust_stock_new_quantity(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        inv = InventoryFactory(
            tenant=tenant, product=product, branch=branch, quantity=100
        )

        response = authenticated_client.post(
            reverse('inventory:adjust-stock', kwargs={'inventory_id': inv.id}),
            {'new_quantity': '85.000', 'reason': 'recount'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        assert Decimal(response.data['quantity']) == Decimal('85')

    def test_adjust_stock_difference(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        inv = InventoryFactory(
            tenant=tenant, product=product, branch=branch, quantity=100
        )

        response = authenticated_client.post(
            reverse('inventory:adjust-stock', kwargs={'inventory_id': inv.id}),
            {'difference': '-10.000', 'reason': 'damage'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        assert Decimal(response.data['quantity']) == Decimal('90')


@pytest.mark.django_db
@pytest.mark.integration
class TestMovementsAPI:
    def test_list_movements(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        InventoryService.load_initial_stock(
            tenant=tenant, product=product, branch=branch,
            quantity=Decimal('100'),
        )

        response = authenticated_client.get(
            reverse('inventory:movement-list')
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['count'] >= 1

    def test_filter_movements_by_product(self, authenticated_client, tenant):
        p1 = ProductFactory(tenant=tenant)
        p2 = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        InventoryService.load_initial_stock(
            tenant=tenant, product=p1, branch=branch, quantity=Decimal('50'),
        )
        InventoryService.load_initial_stock(
            tenant=tenant, product=p2, branch=branch, quantity=Decimal('30'),
        )

        response = authenticated_client.get(
            reverse('inventory:movement-list') + f'?product={p1.id}'
        )
        assert response.data['count'] == 1


@pytest.mark.django_db
@pytest.mark.integration
class TestTransferAPI:
    def test_create_transfer(self, authenticated_client, tenant):
        b1 = BranchFactory(tenant=tenant)
        b2 = BranchFactory(tenant=tenant)
        product = ProductFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=b1, quantity=100)

        response = authenticated_client.post(
            reverse('inventory:transfer-list'),
            {
                'from_branch_id': str(b1.id),
                'to_branch_id': str(b2.id),
                'reason': 'Restock',
                'items': [
                    {'product_id': str(product.id), 'quantity': '20.000'},
                ],
            },
            format='json',
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['status'] == 'pending'
        assert len(response.data['items']) == 1

    def test_create_transfer_same_branch_fails(self, authenticated_client, tenant):
        b1 = BranchFactory(tenant=tenant)
        product = ProductFactory(tenant=tenant)

        response = authenticated_client.post(
            reverse('inventory:transfer-list'),
            {
                'from_branch_id': str(b1.id),
                'to_branch_id': str(b1.id),
                'items': [
                    {'product_id': str(product.id), 'quantity': '10.000'},
                ],
            },
            format='json',
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_full_transfer_flow(self, authenticated_client, tenant, user):
        b1 = BranchFactory(tenant=tenant)
        b2 = BranchFactory(tenant=tenant)
        product = ProductFactory(tenant=tenant)
        InventoryFactory(tenant=tenant, product=product, branch=b1, quantity=100)
        InventoryFactory(tenant=tenant, product=product, branch=b2, quantity=0)

        # Create
        resp = authenticated_client.post(
            reverse('inventory:transfer-list'),
            {
                'from_branch_id': str(b1.id),
                'to_branch_id': str(b2.id),
                'items': [
                    {'product_id': str(product.id), 'quantity': '25.000'},
                ],
            },
            format='json',
        )
        transfer_id = resp.data['id']
        item_id = resp.data['items'][0]['id']

        # Approve
        resp = authenticated_client.post(
            reverse('inventory:transfer-approve', kwargs={'pk': transfer_id})
        )
        assert resp.data['status'] == 'approved'

        # Ship
        resp = authenticated_client.post(
            reverse('inventory:transfer-ship', kwargs={'pk': transfer_id})
        )
        assert resp.data['status'] == 'in_transit'

        # Receive
        resp = authenticated_client.post(
            reverse('inventory:transfer-receive', kwargs={'pk': transfer_id}),
            {
                'items': [
                    {'transfer_item_id': item_id, 'quantity_received': '25.000'},
                ],
            },
            format='json',
        )
        assert resp.data['status'] == 'completed'

        # Verify inventory
        inv_from = Inventory.objects.get(product=product, branch=b1)
        inv_to = Inventory.objects.get(product=product, branch=b2)
        assert inv_from.quantity == Decimal('75')
        assert inv_to.quantity == Decimal('25')

    def test_cancel_transfer(self, authenticated_client, tenant):
        b1 = BranchFactory(tenant=tenant)
        b2 = BranchFactory(tenant=tenant)
        product = ProductFactory(tenant=tenant)

        resp = authenticated_client.post(
            reverse('inventory:transfer-list'),
            {
                'from_branch_id': str(b1.id),
                'to_branch_id': str(b2.id),
                'items': [
                    {'product_id': str(product.id), 'quantity': '10.000'},
                ],
            },
            format='json',
        )
        transfer_id = resp.data['id']

        resp = authenticated_client.post(
            reverse('inventory:transfer-cancel', kwargs={'pk': transfer_id})
        )
        assert resp.data['status'] == 'cancelled'

    def test_list_transfers(self, authenticated_client, tenant):
        b1 = BranchFactory(tenant=tenant)
        b2 = BranchFactory(tenant=tenant)
        product = ProductFactory(tenant=tenant)

        TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': product.id, 'quantity': Decimal('10')}],
        )

        response = authenticated_client.get(
            reverse('inventory:transfer-list')
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1

    def test_filter_transfers_by_status(self, authenticated_client, tenant):
        b1 = BranchFactory(tenant=tenant)
        b2 = BranchFactory(tenant=tenant)
        product = ProductFactory(tenant=tenant)

        TransferService.create_transfer(
            tenant=tenant, from_branch_id=b1.id, to_branch_id=b2.id,
            items_data=[{'product_id': product.id, 'quantity': Decimal('10')}],
        )

        response = authenticated_client.get(
            reverse('inventory:transfer-list') + '?status=pending'
        )
        assert len(response.data['results']) == 1

        response = authenticated_client.get(
            reverse('inventory:transfer-list') + '?status=completed'
        )
        assert len(response.data['results']) == 0
