from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import FailedLoginAttempt, PasswordResetToken, User, UserSession


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('email', 'first_name', 'last_name', 'tenant', 'is_active', 'is_staff')
    list_filter = ('is_active', 'is_staff', 'is_superuser', 'email_verified')
    search_fields = ('email', 'first_name', 'last_name')
    ordering = ('email',)
    readonly_fields = ('id', 'created_at', 'updated_at', 'last_login_at')

    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal info', {'fields': ('first_name', 'last_name', 'phone', 'avatar_url')}),
        ('Tenant', {'fields': ('tenant',)}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Security', {'fields': ('email_verified', 'failed_login_attempts', 'locked_until')}),
        ('Dates', {'fields': ('last_login_at', 'password_changed_at', 'created_at', 'updated_at')}),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'tenant', 'first_name', 'last_name', 'password1', 'password2'),
        }),
    )


@admin.register(UserSession)
class UserSessionAdmin(admin.ModelAdmin):
    list_display = ('user', 'ip_address', 'is_active', 'revoked', 'created_at')
    list_filter = ('is_active', 'revoked')
    readonly_fields = ('id', 'created_at')


@admin.register(PasswordResetToken)
class PasswordResetTokenAdmin(admin.ModelAdmin):
    list_display = ('user', 'used', 'expires_at', 'created_at')
    list_filter = ('used',)
    readonly_fields = ('id', 'created_at')


@admin.register(FailedLoginAttempt)
class FailedLoginAttemptAdmin(admin.ModelAdmin):
    list_display = ('email', 'ip_address', 'failure_reason', 'created_at')
    list_filter = ('failure_reason',)
    readonly_fields = ('id', 'created_at')
