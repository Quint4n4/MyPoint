from django.contrib import admin

from .models import Branch, TenantConfiguration


@admin.register(Branch)
class BranchAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'tenant', 'is_active', 'is_main', 'city')
    list_filter = ('is_active', 'is_main', 'country')
    search_fields = ('name', 'code', 'city')
    readonly_fields = ('id', 'created_at', 'updated_at')


@admin.register(TenantConfiguration)
class TenantConfigurationAdmin(admin.ModelAdmin):
    list_display = ('tenant', 'business_type', 'currency', 'default_tax_rate')
    list_filter = ('business_type',)
    readonly_fields = ('id', 'created_at', 'updated_at')
