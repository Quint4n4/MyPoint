from rest_framework import serializers

from .models import Permission, Role, RolePermission, UserRole


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = ['id', 'name', 'category', 'display_name', 'description', 'risk_level']
        read_only_fields = fields


class RoleListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = [
            'id', 'name', 'display_name', 'description',
            'hierarchy_level', 'is_system_role',
        ]
        read_only_fields = fields


class RoleDetailSerializer(serializers.ModelSerializer):
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = Role
        fields = [
            'id', 'name', 'display_name', 'description',
            'hierarchy_level', 'is_system_role', 'permissions',
        ]
        read_only_fields = fields

    def get_permissions(self, obj):
        role_perms = RolePermission.objects.filter(role=obj).select_related('permission')
        return PermissionSerializer(
            [rp.permission for rp in role_perms], many=True
        ).data


class UserRoleSerializer(serializers.ModelSerializer):
    role_name = serializers.CharField(source='role.display_name', read_only=True)
    role_slug = serializers.CharField(source='role.name', read_only=True)

    class Meta:
        model = UserRole
        fields = [
            'id', 'role', 'role_name', 'role_slug',
            'all_branches', 'branch_ids',
            'valid_from', 'valid_until', 'is_active',
            'assigned_at', 'notes',
        ]
        read_only_fields = ['id', 'assigned_at', 'valid_from']


class AssignRoleSerializer(serializers.Serializer):
    role_id = serializers.UUIDField()
    all_branches = serializers.BooleanField(default=False)
    branch_ids = serializers.ListField(
        child=serializers.UUIDField(), required=False, default=list
    )
    notes = serializers.CharField(required=False, default='')
