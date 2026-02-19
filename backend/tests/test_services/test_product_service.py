import pytest
from decimal import Decimal

from apps.products.models import BranchProductPrice, Product
from apps.products.services import CategoryService, ProductService
from tests.factories import (
    BranchFactory,
    ProductCategoryFactory,
    ProductFactory,
    TenantFactory,
)


@pytest.mark.django_db
class TestProductServiceCreate:
    def test_create_product(self):
        tenant = TenantFactory()
        product = ProductService.create_product(
            tenant=tenant,
            data={
                'name': 'Test Product',
                'sku': 'TST-001',
                'base_price': Decimal('25.00'),
            },
        )
        assert product.name == 'Test Product'
        assert product.sku == 'TST-001'
        assert product.tenant == tenant

    def test_create_product_auto_sku(self):
        tenant = TenantFactory()
        product = ProductService.create_product(
            tenant=tenant,
            data={
                'name': 'Auto SKU Product',
                'base_price': Decimal('10.00'),
            },
        )
        assert product.sku.startswith('PRD-')

    def test_create_service_product_no_inventory(self):
        tenant = TenantFactory()
        product = ProductService.create_product(
            tenant=tenant,
            data={
                'name': 'Haircut',
                'base_price': Decimal('150.00'),
                'product_type': 'service',
            },
        )
        assert product.requires_inventory is False


@pytest.mark.django_db
class TestProductServicePricing:
    def test_set_branch_price(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant, base_price=Decimal('100.00'))
        branch = BranchFactory(tenant=tenant)

        bp = ProductService.set_branch_price(
            product=product, branch=branch, price=Decimal('85.00')
        )
        assert bp.price == Decimal('85.00')
        assert bp.is_active is True

    def test_set_branch_price_deactivates_previous(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        bp1 = ProductService.set_branch_price(
            product=product, branch=branch, price=Decimal('90.00')
        )
        bp2 = ProductService.set_branch_price(
            product=product, branch=branch, price=Decimal('85.00')
        )
        bp1.refresh_from_db()
        assert bp1.is_active is False
        assert bp2.is_active is True

    def test_get_price_for_branch_with_custom_price(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant, base_price=Decimal('100.00'))
        branch = BranchFactory(tenant=tenant)
        ProductService.set_branch_price(
            product=product, branch=branch, price=Decimal('85.00')
        )
        price = ProductService.get_price_for_branch(product, branch)
        assert price == Decimal('85.00')

    def test_get_price_for_branch_falls_back_to_base(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant, base_price=Decimal('100.00'))
        branch = BranchFactory(tenant=tenant)
        price = ProductService.get_price_for_branch(product, branch)
        assert price == Decimal('100.00')


@pytest.mark.django_db
class TestProductServiceSearch:
    def test_search_by_name(self):
        tenant = TenantFactory()
        ProductFactory(tenant=tenant, name='Coca Cola 600ml')
        ProductFactory(tenant=tenant, name='Pepsi 600ml')

        results = ProductService.search_products(tenant, 'coca')
        assert results.count() == 1
        assert results.first().name == 'Coca Cola 600ml'

    def test_search_by_sku(self):
        tenant = TenantFactory()
        ProductFactory(tenant=tenant, name='Product A', sku='ABC-001')
        results = ProductService.search_products(tenant, 'ABC-001')
        assert results.count() == 1

    def test_search_by_barcode(self):
        tenant = TenantFactory()
        ProductFactory(tenant=tenant, name='Product A', barcode='7501234567890')
        results = ProductService.search_products(tenant, '7501234567890')
        assert results.count() == 1

    def test_search_filters_by_category(self):
        tenant = TenantFactory()
        cat = ProductCategoryFactory(tenant=tenant)
        ProductFactory(tenant=tenant, name='In Cat', category=cat)
        ProductFactory(tenant=tenant, name='No Cat')

        results = ProductService.search_products(
            tenant, query='', category_id=cat.id
        )
        assert results.count() == 1


@pytest.mark.django_db
class TestCategoryService:
    def test_deactivate_with_children(self):
        tenant = TenantFactory()
        parent = ProductCategoryFactory(tenant=tenant)
        child = ProductCategoryFactory(tenant=tenant, parent=parent)

        CategoryService.deactivate_with_children(parent)
        parent.refresh_from_db()
        child.refresh_from_db()
        assert parent.is_active is False
        assert child.is_active is False

    def test_can_delete_empty_category(self):
        cat = ProductCategoryFactory()
        can, reason = CategoryService.can_delete(cat)
        assert can is True

    def test_cannot_delete_category_with_products(self):
        tenant = TenantFactory()
        cat = ProductCategoryFactory(tenant=tenant)
        ProductFactory(tenant=tenant, category=cat)

        can, reason = CategoryService.can_delete(cat)
        assert can is False
        assert 'products' in reason.lower()
