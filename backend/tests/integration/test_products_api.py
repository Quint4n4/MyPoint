import pytest
from decimal import Decimal
from django.urls import reverse
from rest_framework import status

from apps.products.models import Product, ProductCategory
from tests.factories import (
    BranchFactory,
    ProductCategoryFactory,
    ProductFactory,
    TenantFactory,
)


@pytest.mark.django_db
@pytest.mark.integration
class TestCategoryAPI:
    def test_list_categories(self, authenticated_client, tenant):
        ProductCategoryFactory(tenant=tenant, name='Drinks')
        ProductCategoryFactory(tenant=tenant, name='Food')

        response = authenticated_client.get(
            reverse('products:category-list')
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 2

    def test_list_categories_tenant_isolation(self, authenticated_client, tenant):
        ProductCategoryFactory(tenant=tenant, name='My Category')
        other = TenantFactory()
        ProductCategoryFactory(tenant=other, name='Other Category')

        response = authenticated_client.get(
            reverse('products:category-list')
        )
        names = [c['name'] for c in response.data['results']]
        assert 'My Category' in names
        assert 'Other Category' not in names

    def test_create_category(self, authenticated_client):
        response = authenticated_client.post(
            reverse('products:category-list'),
            {'name': 'Electronics'},
            format='json',
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['name'] == 'Electronics'
        assert response.data['slug'] == 'electronics'

    def test_create_subcategory(self, authenticated_client, tenant):
        parent = ProductCategoryFactory(tenant=tenant, name='Food')
        response = authenticated_client.post(
            reverse('products:category-list'),
            {'name': 'Fruits', 'parent': str(parent.id)},
            format='json',
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['parent'] == str(parent.id)

    def test_create_category_max_depth(self, authenticated_client, tenant):
        level0 = ProductCategoryFactory(tenant=tenant)
        level1 = ProductCategoryFactory(tenant=tenant, parent=level0)
        level2 = ProductCategoryFactory(tenant=tenant, parent=level1)

        response = authenticated_client.post(
            reverse('products:category-list'),
            {'name': 'Too Deep', 'parent': str(level2.id)},
            format='json',
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_update_category(self, authenticated_client, tenant):
        cat = ProductCategoryFactory(tenant=tenant, name='Old Name')
        response = authenticated_client.patch(
            reverse('products:category-detail', kwargs={'pk': cat.id}),
            {'name': 'New Name'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['name'] == 'New Name'

    def test_delete_empty_category(self, authenticated_client, tenant):
        cat = ProductCategoryFactory(tenant=tenant)
        response = authenticated_client.delete(
            reverse('products:category-detail', kwargs={'pk': cat.id})
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert ProductCategory.objects.filter(id=cat.id).count() == 0
        assert ProductCategory.all_objects.filter(id=cat.id).count() == 1

    def test_cannot_delete_category_with_products(
        self, authenticated_client, tenant
    ):
        cat = ProductCategoryFactory(tenant=tenant)
        ProductFactory(tenant=tenant, category=cat)

        response = authenticated_client.delete(
            reverse('products:category-detail', kwargs={'pk': cat.id})
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_category_tree(self, authenticated_client, tenant):
        parent = ProductCategoryFactory(tenant=tenant, name='Food')
        ProductCategoryFactory(tenant=tenant, name='Fruits', parent=parent)

        response = authenticated_client.get(
            reverse('products:category-tree')
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) >= 1
        food = next(c for c in response.data if c['name'] == 'Food')
        assert len(food['children']) == 1
        assert food['children'][0]['name'] == 'Fruits'

    def test_deactivate_category_with_children(
        self, authenticated_client, tenant
    ):
        parent = ProductCategoryFactory(tenant=tenant)
        child = ProductCategoryFactory(tenant=tenant, parent=parent)

        response = authenticated_client.post(
            reverse(
                'products:category-deactivate', kwargs={'pk': parent.id}
            )
        )
        assert response.status_code == status.HTTP_200_OK
        parent.refresh_from_db()
        child.refresh_from_db()
        assert parent.is_active is False
        assert child.is_active is False


@pytest.mark.django_db
@pytest.mark.integration
class TestProductAPI:
    def test_list_products(self, authenticated_client, tenant):
        ProductFactory(tenant=tenant, name='Product A')
        ProductFactory(tenant=tenant, name='Product B')

        response = authenticated_client.get(reverse('products:product-list'))
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 2

    def test_list_products_tenant_isolation(
        self, authenticated_client, tenant
    ):
        ProductFactory(tenant=tenant, name='My Product')
        other = TenantFactory()
        ProductFactory(tenant=other, name='Other Product')

        response = authenticated_client.get(reverse('products:product-list'))
        names = [p['name'] for p in response.data['results']]
        assert 'My Product' in names
        assert 'Other Product' not in names

    def test_create_product(self, authenticated_client):
        data = {
            'name': 'Coca Cola 600ml',
            'sku': 'CC-600',
            'base_price': '18.50',
        }
        response = authenticated_client.post(
            reverse('products:product-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['name'] == 'Coca Cola 600ml'
        assert response.data['sku'] == 'CC-600'

    def test_create_product_auto_sku(self, authenticated_client):
        data = {
            'name': 'Auto SKU Product',
            'base_price': '10.00',
        }
        response = authenticated_client.post(
            reverse('products:product-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['sku'].startswith('PRD-')

    def test_create_product_duplicate_sku(self, authenticated_client, tenant):
        ProductFactory(tenant=tenant, sku='DUP-001')
        data = {
            'name': 'Duplicate',
            'sku': 'DUP-001',
            'base_price': '10.00',
        }
        response = authenticated_client.post(
            reverse('products:product-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_retrieve_product(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant, name='Detail Product')
        response = authenticated_client.get(
            reverse('products:product-detail', kwargs={'pk': product.id})
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['name'] == 'Detail Product'
        assert 'branch_prices' in response.data

    def test_update_product(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant, name='Old Name')
        response = authenticated_client.patch(
            reverse('products:product-detail', kwargs={'pk': product.id}),
            {'name': 'New Name'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['name'] == 'New Name'

    def test_delete_product_soft(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        response = authenticated_client.delete(
            reverse('products:product-detail', kwargs={'pk': product.id})
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert Product.objects.filter(id=product.id).count() == 0
        assert Product.all_objects.filter(id=product.id).count() == 1

    def test_filter_by_category(self, authenticated_client, tenant):
        cat = ProductCategoryFactory(tenant=tenant)
        ProductFactory(tenant=tenant, name='In Cat', category=cat)
        ProductFactory(tenant=tenant, name='No Cat')

        response = authenticated_client.get(
            reverse('products:product-list') + f'?category={cat.id}'
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1
        assert response.data['results'][0]['name'] == 'In Cat'

    def test_filter_by_active(self, authenticated_client, tenant):
        ProductFactory(tenant=tenant, name='Active', is_active=True)
        ProductFactory(tenant=tenant, name='Inactive', is_active=False)

        response = authenticated_client.get(
            reverse('products:product-list') + '?is_active=true'
        )
        assert len(response.data['results']) == 1
        assert response.data['results'][0]['name'] == 'Active'

    def test_search_products(self, authenticated_client, tenant):
        ProductFactory(tenant=tenant, name='Coca Cola 600ml')
        ProductFactory(tenant=tenant, name='Pepsi 600ml')

        response = authenticated_client.get(
            reverse('products:product-list') + '?search=coca'
        )
        assert len(response.data['results']) == 1
        assert response.data['results'][0]['name'] == 'Coca Cola 600ml'

    def test_search_endpoint(self, authenticated_client, tenant):
        ProductFactory(tenant=tenant, name='Coca Cola', sku='CC-001')

        response = authenticated_client.get(
            reverse('products:product-search') + '?q=coca'
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 1

    def test_search_endpoint_min_length(self, authenticated_client):
        response = authenticated_client.get(
            reverse('products:product-search') + '?q=c'
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 0


@pytest.mark.django_db
@pytest.mark.integration
class TestBranchPricingAPI:
    def test_get_product_prices(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)
        from apps.products.services import ProductService

        ProductService.set_branch_price(
            product=product, branch=branch, price=Decimal('85.00')
        )

        response = authenticated_client.get(
            reverse('products:product-prices', kwargs={'pk': product.id})
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 1
        assert Decimal(response.data[0]['price']) == Decimal('85.00')

    def test_set_branch_price(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        response = authenticated_client.post(
            reverse(
                'products:product-set-price', kwargs={'pk': product.id}
            ),
            {'branch': str(branch.id), 'price': '95.00'},
            format='json',
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert Decimal(response.data['price']) == Decimal('95.00')

    def test_set_price_deactivates_previous(self, authenticated_client, tenant):
        product = ProductFactory(tenant=tenant)
        branch = BranchFactory(tenant=tenant)

        # First price
        authenticated_client.post(
            reverse(
                'products:product-set-price', kwargs={'pk': product.id}
            ),
            {'branch': str(branch.id), 'price': '90.00'},
            format='json',
        )
        # Second price
        authenticated_client.post(
            reverse(
                'products:product-set-price', kwargs={'pk': product.id}
            ),
            {'branch': str(branch.id), 'price': '85.00'},
            format='json',
        )

        response = authenticated_client.get(
            reverse('products:product-prices', kwargs={'pk': product.id})
        )
        assert len(response.data) == 1
        assert Decimal(response.data[0]['price']) == Decimal('85.00')
