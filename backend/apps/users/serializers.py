from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.roles.models import UserRole
from apps.roles.serializers import UserRoleSerializer

User = get_user_model()


class UserListSerializer(serializers.ModelSerializer):
    roles = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'phone',
            'is_active', 'email_verified', 'last_login_at',
            'created_at', 'roles',
        ]
        read_only_fields = fields

    def get_roles(self, obj):
        user_roles = UserRole.objects.filter(
            user=obj, is_active=True
        ).select_related('role')
        return [
            {'id': str(ur.id), 'name': ur.role.name, 'display_name': ur.role.display_name}
            for ur in user_roles
        ]


class UserDetailSerializer(serializers.ModelSerializer):
    roles = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'phone',
            'avatar_url', 'is_active', 'email_verified',
            'last_login_at', 'language', 'timezone', 'preferences',
            'created_at', 'updated_at', 'roles',
        ]
        read_only_fields = fields

    def get_roles(self, obj):
        user_roles = UserRole.objects.filter(
            user=obj, is_active=True
        ).select_related('role')
        return UserRoleSerializer(user_roles, many=True).data


class UserCreateSerializer(serializers.Serializer):
    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    phone = serializers.CharField(max_length=20, required=False, default='')
    role_id = serializers.UUIDField(required=False)
    all_branches = serializers.BooleanField(default=False, required=False)
    branch_ids = serializers.ListField(
        child=serializers.UUIDField(), required=False, default=list
    )

    def validate_email(self, value):
        tenant = self.context['request'].user.tenant
        if User.objects.filter(tenant=tenant, email=value).exists():
            raise serializers.ValidationError(
                'A user with this email already exists in this organization.'
            )
        return value


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'first_name', 'last_name', 'phone', 'avatar_url',
            'is_active', 'language', 'timezone', 'preferences',
        ]
