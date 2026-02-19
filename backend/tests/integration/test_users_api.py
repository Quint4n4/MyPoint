import pytest
from django.urls import reverse
from rest_framework import status

from apps.roles.models import UserRole
from tests.factories import (
    RoleFactory,
    TenantFactory,
    UserFactory,
    UserRoleFactory,
)


@pytest.mark.django_db
@pytest.mark.integration
class TestUserManagement:
    def test_list_users(self, authenticated_client, tenant, user):
        UserFactory(tenant=tenant, email='teammate@example.com')

        response = authenticated_client.get(reverse('users:user-list'))
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 2  # user + teammate

    def test_list_users_tenant_isolation(self, authenticated_client, tenant):
        other_tenant = TenantFactory()
        UserFactory(tenant=other_tenant, email='outsider@example.com')

        response = authenticated_client.get(reverse('users:user-list'))
        emails = [u['email'] for u in response.data['results']]
        assert 'outsider@example.com' not in emails

    def test_create_user(self, authenticated_client):
        data = {
            'email': 'newuser@example.com',
            'first_name': 'New',
            'last_name': 'User',
        }
        response = authenticated_client.post(
            reverse('users:user-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['user']['email'] == 'newuser@example.com'
        assert 'temporary_password' in response.data

    def test_create_user_with_role(self, authenticated_client):
        role = RoleFactory()
        data = {
            'email': 'roleuser@example.com',
            'first_name': 'Role',
            'last_name': 'User',
            'role_id': str(role.id),
            'all_branches': True,
        }
        response = authenticated_client.post(
            reverse('users:user-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED

    def test_create_user_duplicate_email(self, authenticated_client, tenant):
        UserFactory(tenant=tenant, email='dupe@example.com')
        data = {
            'email': 'dupe@example.com',
            'first_name': 'Dupe',
            'last_name': 'User',
        }
        response = authenticated_client.post(
            reverse('users:user-list'), data, format='json'
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_update_user(self, authenticated_client, tenant):
        target = UserFactory(tenant=tenant, first_name='Old')
        response = authenticated_client.patch(
            reverse('users:user-detail', kwargs={'pk': target.id}),
            {'first_name': 'New'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK

    def test_deactivate_user(self, authenticated_client, tenant):
        target = UserFactory(tenant=tenant)
        response = authenticated_client.delete(
            reverse('users:user-detail', kwargs={'pk': target.id})
        )
        assert response.status_code == status.HTTP_200_OK
        target.refresh_from_db()
        assert target.is_active is False

    def test_cannot_deactivate_self(self, authenticated_client, user):
        response = authenticated_client.delete(
            reverse('users:user-detail', kwargs={'pk': user.id})
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_get_me(self, authenticated_client, user):
        response = authenticated_client.get(reverse('users:user-me'))
        assert response.status_code == status.HTTP_200_OK
        assert response.data['email'] == user.email


@pytest.mark.django_db
@pytest.mark.integration
class TestUserRoleAssignment:
    def test_assign_role(self, authenticated_client, tenant):
        target = UserFactory(tenant=tenant)
        role = RoleFactory()

        response = authenticated_client.post(
            reverse('users:user-assign-role', kwargs={'pk': target.id}),
            {'role_id': str(role.id), 'all_branches': True},
            format='json',
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert UserRole.objects.filter(user=target, role=role).exists()

    def test_remove_role(self, authenticated_client, tenant):
        target = UserFactory(tenant=tenant)
        role = RoleFactory()
        UserRoleFactory(user=target, role=role)

        response = authenticated_client.delete(
            reverse(
                'users:user-remove-role',
                kwargs={'pk': target.id, 'role_id': role.id},
            )
        )
        assert response.status_code == status.HTTP_200_OK

    def test_list_user_roles(self, authenticated_client, tenant):
        target = UserFactory(tenant=tenant)
        role = RoleFactory()
        UserRoleFactory(user=target, role=role)

        response = authenticated_client.get(
            reverse('users:user-roles', kwargs={'pk': target.id})
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 1

    def test_get_user_permissions(self, authenticated_client, tenant):
        from tests.factories import PermissionFactory, RolePermissionFactory

        target = UserFactory(tenant=tenant)
        role = RoleFactory()
        perm = PermissionFactory(name='test:perm_view')
        RolePermissionFactory(role=role, permission=perm)
        UserRoleFactory(user=target, role=role)

        response = authenticated_client.get(
            reverse('users:user-permissions', kwargs={'pk': target.id})
        )
        assert response.status_code == status.HTTP_200_OK
        assert 'test:perm_view' in response.data['permissions']

    def test_assign_nonexistent_role(self, authenticated_client, tenant):
        import uuid
        target = UserFactory(tenant=tenant)

        response = authenticated_client.post(
            reverse('users:user-assign-role', kwargs={'pk': target.id}),
            {'role_id': str(uuid.uuid4())},
            format='json',
        )
        assert response.status_code == status.HTTP_404_NOT_FOUND
