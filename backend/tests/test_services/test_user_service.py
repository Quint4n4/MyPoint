import pytest

from apps.roles.models import UserRole
from apps.users.services import UserService
from tests.factories import (
    PermissionFactory,
    RoleFactory,
    RolePermissionFactory,
    TenantFactory,
    UserFactory,
    UserRoleFactory,
)


@pytest.mark.django_db
class TestUserServiceCreate:
    def test_create_user(self):
        tenant = TenantFactory()
        data = {
            'email': 'new@example.com',
            'first_name': 'New',
            'last_name': 'User',
        }
        user, temp_password = UserService.create_user(tenant, data)

        assert user.email == 'new@example.com'
        assert user.tenant == tenant
        assert user.check_password(temp_password)
        assert user.password_changed_at is None  # Force change on first login

    def test_create_user_with_role(self):
        tenant = TenantFactory()
        role = RoleFactory(name='cashier_test', hierarchy_level=7)
        data = {
            'email': 'cashier@example.com',
            'first_name': 'Cash',
            'last_name': 'Ier',
            'role_id': str(role.id),
            'all_branches': True,
        }
        user, _ = UserService.create_user(tenant, data)

        assert UserRole.objects.filter(user=user, role=role).exists()


@pytest.mark.django_db
class TestUserServiceRoles:
    def test_assign_role(self):
        user = UserFactory()
        role = RoleFactory()
        user_role, error = UserService.assign_role(user, role.id, all_branches=True)

        assert error is None
        assert user_role.user == user
        assert user_role.role == role
        assert user_role.all_branches is True

    def test_assign_nonexistent_role(self):
        user = UserFactory()
        import uuid
        user_role, error = UserService.assign_role(user, uuid.uuid4())
        assert user_role is None
        assert error == 'role_not_found'

    def test_remove_role(self):
        ur = UserRoleFactory()
        success = UserService.remove_role(ur.user, ur.role.id)
        assert success is True
        ur.refresh_from_db()
        assert ur.is_active is False

    def test_remove_nonexistent_role(self):
        user = UserFactory()
        import uuid
        success = UserService.remove_role(user, uuid.uuid4())
        assert success is False


@pytest.mark.django_db
class TestUserServicePermissions:
    def test_get_user_permissions(self):
        user = UserFactory()
        role = RoleFactory()
        perm1 = PermissionFactory(name='products:read')
        perm2 = PermissionFactory(name='sales:create')
        RolePermissionFactory(role=role, permission=perm1)
        RolePermissionFactory(role=role, permission=perm2)
        UserRoleFactory(user=user, role=role)

        perms = UserService.get_user_permissions(user)
        assert 'products:read' in perms
        assert 'sales:create' in perms

    def test_user_has_permission(self):
        user = UserFactory()
        role = RoleFactory()
        perm = PermissionFactory(name='inventory:read')
        RolePermissionFactory(role=role, permission=perm)
        UserRoleFactory(user=user, role=role)

        assert UserService.user_has_permission(user, 'inventory:read') is True
        assert UserService.user_has_permission(user, 'inventory:write') is False

    def test_deactivate_user(self):
        user = UserFactory()
        UserRoleFactory(user=user)

        UserService.deactivate_user(user)
        user.refresh_from_db()

        assert user.is_active is False
        assert UserRole.objects.filter(user=user, is_active=True).count() == 0
