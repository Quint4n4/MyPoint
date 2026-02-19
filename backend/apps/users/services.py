import secrets

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from apps.roles.models import Role, UserRole

User = get_user_model()


class UserService:
    @staticmethod
    def generate_temp_password():
        return secrets.token_urlsafe(12)

    @staticmethod
    @transaction.atomic
    def create_user(tenant, data, created_by=None):
        temp_password = UserService.generate_temp_password()

        user = User.objects.create_user(
            email=data['email'],
            tenant=tenant,
            password=temp_password,
            first_name=data['first_name'],
            last_name=data['last_name'],
            phone=data.get('phone', ''),
            password_changed_at=None,  # Force password change on first login
        )

        # Assign role if provided
        role_id = data.get('role_id')
        if role_id:
            try:
                role = Role.objects.get(id=role_id)
                UserRole.objects.create(
                    user=user,
                    role=role,
                    all_branches=data.get('all_branches', False),
                    branch_ids=data.get('branch_ids', []),
                    assigned_by=created_by,
                )
            except Role.DoesNotExist:
                pass

        return user, temp_password

    @staticmethod
    def assign_role(user, role_id, all_branches=False, branch_ids=None, assigned_by=None):
        try:
            role = Role.objects.get(id=role_id)
        except Role.DoesNotExist:
            return None, 'role_not_found'

        user_role, created = UserRole.objects.update_or_create(
            user=user,
            role=role,
            defaults={
                'all_branches': all_branches,
                'branch_ids': branch_ids or [],
                'is_active': True,
                'assigned_by': assigned_by,
            },
        )
        return user_role, None

    @staticmethod
    def remove_role(user, role_id):
        try:
            user_role = UserRole.objects.get(user=user, role_id=role_id)
        except UserRole.DoesNotExist:
            return False

        user_role.is_active = False
        user_role.save(update_fields=['is_active'])
        return True

    @staticmethod
    def get_user_permissions(user):
        user_roles = UserRole.objects.filter(
            user=user, is_active=True
        ).select_related('role')

        permissions = set()
        for ur in user_roles:
            role_perms = ur.role.role_permissions.select_related('permission')
            for rp in role_perms:
                permissions.add(rp.permission.name)

        return sorted(permissions)

    @staticmethod
    def user_has_permission(user, permission_name):
        return UserRole.objects.filter(
            user=user,
            is_active=True,
            role__role_permissions__permission__name=permission_name,
        ).exists()

    @staticmethod
    def deactivate_user(user):
        user.is_active = False
        user.save(update_fields=['is_active'])
        UserRole.objects.filter(user=user).update(is_active=False)
