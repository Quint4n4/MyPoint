from rest_framework.permissions import BasePermission

from apps.roles.models import UserRole


class IsTenantMember(BasePermission):
    def has_object_permission(self, request, view, obj):
        if hasattr(obj, 'tenant_id'):
            return obj.tenant_id == request.user.tenant_id
        return True


class HasPermission(BasePermission):
    """
    Check that the authenticated user has a specific permission.
    Usage: set `required_permission` on the view class.

        class MyView(APIView):
            permission_classes = [IsAuthenticated, HasPermission]
            required_permission = 'products:create'
    """

    def has_permission(self, request, view):
        required = getattr(view, 'required_permission', None)
        if not required:
            return True

        if not request.user or not request.user.is_authenticated:
            return False

        if request.user.is_superuser:
            return True

        return UserRole.objects.filter(
            user=request.user,
            is_active=True,
            role__role_permissions__permission__name=required,
        ).exists()


class HasAnyPermission(BasePermission):
    """
    Check that the user has at least one of the required permissions.
    Usage: set `required_permissions` (list) on the view class.
    """

    def has_permission(self, request, view):
        required = getattr(view, 'required_permissions', [])
        if not required:
            return True

        if not request.user or not request.user.is_authenticated:
            return False

        if request.user.is_superuser:
            return True

        return UserRole.objects.filter(
            user=request.user,
            is_active=True,
            role__role_permissions__permission__name__in=required,
        ).exists()


class IsBranchMember(BasePermission):
    """
    Check that the user has access to the branch referenced in the object.
    """

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False

        if request.user.is_superuser:
            return True

        branch_id = getattr(obj, 'branch_id', None)
        if branch_id is None:
            return True

        user_roles = UserRole.objects.filter(
            user=request.user, is_active=True
        )

        for ur in user_roles:
            if ur.all_branches:
                return True
            if str(branch_id) in [str(bid) for bid in ur.branch_ids]:
                return True

        return False
