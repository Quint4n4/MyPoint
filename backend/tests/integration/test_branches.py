import pytest
from django.urls import reverse
from rest_framework import status

from apps.branches.models import Branch
from tests.factories import BranchFactory, TenantFactory, UserFactory


@pytest.mark.django_db
@pytest.mark.integration
class TestBranchCRUD:
    def test_list_branches(self, authenticated_client, tenant):
        BranchFactory(tenant=tenant, name='Branch A')
        BranchFactory(tenant=tenant, name='Branch B')

        response = authenticated_client.get(reverse('branches:branch-list'))
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 2

    def test_list_branches_tenant_isolation(self, authenticated_client, tenant):
        BranchFactory(tenant=tenant, name='My Branch')
        other_tenant = TenantFactory()
        BranchFactory(tenant=other_tenant, name='Other Branch')

        response = authenticated_client.get(reverse('branches:branch-list'))
        assert response.status_code == status.HTTP_200_OK
        names = [b['name'] for b in response.data['results']]
        assert 'My Branch' in names
        assert 'Other Branch' not in names

    def test_create_branch(self, authenticated_client):
        data = {
            'name': 'New Branch',
            'code': 'NEW-001',
            'address': '123 Main St',
        }
        response = authenticated_client.post(
            reverse('branches:branch-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['name'] == 'New Branch'
        assert response.data['code'] == 'NEW-001'

    def test_create_first_branch_is_main(self, authenticated_client):
        data = {
            'name': 'First Branch',
            'code': 'FIRST-001',
            'address': '123 Main St',
        }
        response = authenticated_client.post(
            reverse('branches:branch-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['is_main'] is True

    def test_create_branch_duplicate_code(self, authenticated_client, tenant):
        BranchFactory(tenant=tenant, code='DUP-001')
        data = {
            'name': 'Duplicate',
            'code': 'DUP-001',
            'address': '456 Other St',
        }
        response = authenticated_client.post(
            reverse('branches:branch-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_update_branch(self, authenticated_client, tenant):
        branch = BranchFactory(tenant=tenant)
        data = {'name': 'Updated Name'}
        response = authenticated_client.patch(
            reverse('branches:branch-detail', kwargs={'pk': branch.id}),
            data,
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['name'] == 'Updated Name'

    def test_delete_branch_soft(self, authenticated_client, tenant):
        branch = BranchFactory(tenant=tenant)
        response = authenticated_client.delete(
            reverse('branches:branch-detail', kwargs={'pk': branch.id})
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert Branch.objects.filter(id=branch.id).count() == 0
        assert Branch.all_objects.filter(id=branch.id).count() == 1

    def test_set_main_branch(self, authenticated_client, tenant):
        b1 = BranchFactory(tenant=tenant, is_main=True)
        b2 = BranchFactory(tenant=tenant, is_main=False)

        response = authenticated_client.post(
            reverse('branches:branch-set-main', kwargs={'pk': b2.id})
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['is_main'] is True
        b1.refresh_from_db()
        assert b1.is_main is False


@pytest.mark.django_db
@pytest.mark.integration
class TestTenantConfiguration:
    def test_get_config_creates_default(self, authenticated_client):
        response = authenticated_client.get(
            reverse('branches:tenant-config')
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['business_type'] == 'retail'
        assert response.data['currency'] == 'MXN'

    def test_update_config(self, authenticated_client):
        # First GET to create
        authenticated_client.get(reverse('branches:tenant-config'))

        response = authenticated_client.put(
            reverse('branches:tenant-config'),
            {
                'business_type': 'food',
                'default_tax_rate': '16.00',
                'enable_expiry_dates': True,
            },
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['business_type'] == 'food'
        assert response.data['enable_expiry_dates'] is True
