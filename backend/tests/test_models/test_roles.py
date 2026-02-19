import pytest

from apps.roles.models import Permission, Role, RolePermission, UserRole
from tests.factories import (
    PermissionFactory,
    RoleFactory,
    RolePermissionFactory,
    UserFactory,
    UserRoleFactory,
)


@pytest.mark.django_db
class TestRoleModel:
    def test_create_role(self):
        role = RoleFactory(name='manager', display_name='Manager', hierarchy_level=4)
        assert role.name == 'manager'
        assert role.display_name == 'Manager'
        assert role.hierarchy_level == 4

    def test_role_str(self):
        role = RoleFactory(display_name='Cajero')
        assert str(role) == 'Cajero'

    def test_role_unique_name(self):
        RoleFactory(name='unique_role')
        with pytest.raises(Exception):
            RoleFactory(name='unique_role')

    def test_role_ordering(self):
        r1 = RoleFactory(hierarchy_level=5)
        r2 = RoleFactory(hierarchy_level=1)
        r3 = RoleFactory(hierarchy_level=3)
        roles = list(Role.objects.filter(id__in=[r1.id, r2.id, r3.id]))
        assert roles[0].hierarchy_level <= roles[1].hierarchy_level


@pytest.mark.django_db
class TestPermissionModel:
    def test_create_permission(self):
        perm = PermissionFactory(
            name='products:create', category='products', display_name='Create Products'
        )
        assert perm.name == 'products:create'
        assert perm.category == 'products'
        assert perm.risk_level == 'low'

    def test_permission_unique_name(self):
        PermissionFactory(name='unique_perm')
        with pytest.raises(Exception):
            PermissionFactory(name='unique_perm')


@pytest.mark.django_db
class TestRolePermissionModel:
    def test_assign_permission_to_role(self):
        rp = RolePermissionFactory()
        assert rp.role is not None
        assert rp.permission is not None

    def test_unique_role_permission(self):
        rp = RolePermissionFactory()
        with pytest.raises(Exception):
            RolePermissionFactory(role=rp.role, permission=rp.permission)


@pytest.mark.django_db
class TestUserRoleModel:
    def test_assign_role_to_user(self):
        ur = UserRoleFactory()
        assert ur.user is not None
        assert ur.role is not None
        assert ur.is_active is True

    def test_unique_user_role(self):
        ur = UserRoleFactory()
        with pytest.raises(Exception):
            UserRoleFactory(user=ur.user, role=ur.role)

    def test_user_role_with_branches(self):
        import uuid
        branch_id = str(uuid.uuid4())
        ur = UserRoleFactory(all_branches=False, branch_ids=[branch_id])
        assert ur.all_branches is False
        assert branch_id in ur.branch_ids
