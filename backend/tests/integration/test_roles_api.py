import pytest
from django.urls import reverse
from rest_framework import status

from tests.factories import PermissionFactory, RoleFactory, RolePermissionFactory


@pytest.mark.django_db
@pytest.mark.integration
class TestRolesAPI:
    def test_list_roles(self, authenticated_client):
        RoleFactory(name='owner_api', display_name='Owner', hierarchy_level=3)
        RoleFactory(name='cashier_api', display_name='Cashier', hierarchy_level=7)

        response = authenticated_client.get(reverse('roles:role-list'))
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) >= 2

    def test_role_detail_includes_permissions(self, authenticated_client):
        role = RoleFactory(name='test_role_detail')
        perm = PermissionFactory(name='test:read')
        RolePermissionFactory(role=role, permission=perm)

        response = authenticated_client.get(
            reverse('roles:role-detail', kwargs={'pk': role.id})
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.data['name'] == 'test_role_detail'
        assert len(response.data['permissions']) == 1
        assert response.data['permissions'][0]['name'] == 'test:read'

    def test_list_permissions(self, authenticated_client):
        PermissionFactory(name='perm_a')
        PermissionFactory(name='perm_b')

        response = authenticated_client.get(reverse('roles:permission-list'))
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) >= 2

    def test_unauthenticated_cannot_list_roles(self, api_client):
        response = api_client.get(reverse('roles:role-list'))
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
