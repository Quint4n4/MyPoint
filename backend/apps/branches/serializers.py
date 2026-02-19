from rest_framework import serializers

from .models import Branch, TenantConfiguration


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = [
            'id', 'name', 'code', 'email', 'phone',
            'address', 'city', 'state', 'country', 'postal_code',
            'latitude', 'longitude', 'timezone', 'currency',
            'is_active', 'is_main', 'settings',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class BranchCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = [
            'name', 'code', 'email', 'phone',
            'address', 'city', 'state', 'country', 'postal_code',
            'latitude', 'longitude', 'timezone', 'currency',
            'is_main', 'settings',
        ]

    def validate_code(self, value):
        tenant = self.context['request'].user.tenant
        qs = Branch.objects.filter(tenant=tenant, code=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'A branch with this code already exists.'
            )
        return value


class TenantConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = TenantConfiguration
        exclude = ['id', 'tenant']
        read_only_fields = ['created_at', 'updated_at']
