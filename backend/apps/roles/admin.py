from django.contrib import admin

from .models import Permission, Role, RolePermission, UserRole


@admin.register(Role)
class RoleAdmin(admin.ModelAdmin):
    list_display = ('name', 'display_name', 'hierarchy_level', 'is_system_role')
    list_filter = ('is_system_role',)
    search_fields = ('name', 'display_name')
    readonly_fields = ('id', 'created_at')


@admin.register(Permission)
class PermissionAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'display_name', 'risk_level')
    list_filter = ('category', 'risk_level')
    search_fields = ('name', 'display_name')
    readonly_fields = ('id', 'created_at')


@admin.register(RolePermission)
class RolePermissionAdmin(admin.ModelAdmin):
    list_display = ('role', 'permission')
    list_filter = ('role',)
    readonly_fields = ('id', 'created_at')


@admin.register(UserRole)
class UserRoleAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'all_branches', 'is_active', 'assigned_at')
    list_filter = ('role', 'is_active', 'all_branches')
    readonly_fields = ('id', 'assigned_at')
