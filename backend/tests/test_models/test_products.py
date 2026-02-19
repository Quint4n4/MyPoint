import pytest
from decimal import Decimal

from apps.products.models import Product, ProductCategory, BranchProductPrice
from tests.factories import (
    BranchFactory,
    BranchProductPriceFactory,
    ProductCategoryFactory,
    ProductFactory,
    TenantFactory,
)


@pytest.mark.django_db
class TestProductCategoryModel:
    def test_create_category(self):
        cat = ProductCategoryFactory(name='Beverages')
        assert cat.name == 'Beverages'
        assert cat.slug == 'beverages'
        assert cat.is_active is True

    def test_category_str(self):
        cat = ProductCategoryFactory(name='Food')
        assert 'Food' in str(cat)

    def test_auto_slug_generation(self):
        cat = ProductCategoryFactory(name='Fresh Fruits', slug='')
        assert cat.slug == 'fresh-fruits'

    def test_unique_slug_per_tenant(self):
        tenant = TenantFactory()
        ProductCategoryFactory(tenant=tenant, name='Drinks', slug='drinks')
        cat2 = ProductCategoryFactory(tenant=tenant, name='Drinks', slug='')
        assert cat2.slug == 'drinks-1'

    def test_same_slug_different_tenant(self):
        t1 = TenantFactory()
        t2 = TenantFactory()
        c1 = ProductCategoryFactory(tenant=t1, slug='drinks')
        c2 = ProductCategoryFactory(tenant=t2, slug='drinks')
        assert c1.slug == c2.slug
        assert c1.tenant != c2.tenant

    def test_category_hierarchy(self):
        parent = ProductCategoryFactory(name='Food')
        child = ProductCategoryFactory(
            tenant=parent.tenant, name='Fruits', parent=parent
        )
        assert child.parent == parent
        assert child.depth == 1

    def test_category_depth(self):
        root = ProductCategoryFactory(name='Root')
        level1 = ProductCategoryFactory(
            tenant=root.tenant, name='Level 1', parent=root
        )
        level2 = ProductCategoryFactory(
            tenant=root.tenant, name='Level 2', parent=level1
        )
        assert root.depth == 0
        assert level1.depth == 1
        assert level2.depth == 2

    def test_category_soft_delete(self):
        cat = ProductCategoryFactory()
        cat_id = cat.id
        cat.soft_delete()
        assert ProductCategory.objects.filter(id=cat_id).count() == 0
        assert ProductCategory.all_objects.filter(id=cat_id).count() == 1


@pytest.mark.django_db
class TestProductModel:
    def test_create_product(self):
        product = ProductFactory(
            name='Coca Cola 600ml',
            sku='CC-600',
            base_price=Decimal('18.50'),
        )
        assert product.name == 'Coca Cola 600ml'
        assert product.sku == 'CC-600'
        assert product.base_price == Decimal('18.50')
        assert product.is_active is True
        assert product.product_type == 'physical'
        assert product.requires_inventory is True

    def test_product_str(self):
        product = ProductFactory(name='Water', sku='W-001')
        assert 'Water' in str(product)
        assert 'W-001' in str(product)

    def test_product_service_type(self):
        product = ProductFactory(service=True)
        assert product.product_type == 'service'
        assert product.requires_inventory is False

    def test_unique_sku_per_tenant(self):
        tenant = TenantFactory()
        ProductFactory(tenant=tenant, sku='SKU-001')
        with pytest.raises(Exception):
            ProductFactory(tenant=tenant, sku='SKU-001')

    def test_same_sku_different_tenant(self):
        t1 = TenantFactory()
        t2 = TenantFactory()
        p1 = ProductFactory(tenant=t1, sku='SKU-001')
        p2 = ProductFactory(tenant=t2, sku='SKU-001')
        assert p1.sku == p2.sku
        assert p1.tenant != p2.tenant

    def test_generate_sku(self):
        sku = Product.generate_sku()
        assert sku.startswith('PRD-')

    def test_product_soft_delete(self):
        product = ProductFactory()
        pid = product.id
        product.soft_delete()
        assert Product.objects.filter(id=pid).count() == 0
        assert Product.all_objects.filter(id=pid).count() == 1

    def test_product_with_category(self):
        tenant = TenantFactory()
        cat = ProductCategoryFactory(tenant=tenant, name='Drinks')
        product = ProductFactory(tenant=tenant, category=cat)
        assert product.category == cat

    def test_product_default_values(self):
        product = ProductFactory()
        assert product.unit_of_measure == 'unit'
        assert product.tax_included is True
        assert product.is_featured is False
        assert product.images == []
        assert product.custom_fields == {}


@pytest.mark.django_db
class TestBranchProductPriceModel:
    def test_create_branch_price(self):
        tenant = TenantFactory()
        product = ProductFactory(tenant=tenant, base_price=Decimal('100.00'))
        branch = BranchFactory(tenant=tenant)
        bp = BranchProductPriceFactory(
            product=product, branch=branch, price=Decimal('90.00')
        )
        assert bp.price == Decimal('90.00')
        assert bp.is_active is True

    def test_branch_price_str(self):
        bp = BranchProductPriceFactory()
        assert '$' in str(bp)
