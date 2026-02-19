from datetime import timedelta

import pytest
from django.utils import timezone

from apps.authentication.models import User
from tests.factories import TenantFactory, UserFactory


@pytest.mark.django_db
class TestUserModel:
    def test_create_user(self):
        tenant = TenantFactory()
        user = User.objects.create_user(
            email='test@example.com',
            tenant=tenant,
            password='TestPass123!',
            first_name='John',
            last_name='Doe',
        )
        assert user.email == 'test@example.com'
        assert user.tenant == tenant
        assert user.check_password('TestPass123!')
        assert user.is_active is True
        assert user.is_staff is False

    def test_create_user_no_email_raises(self):
        tenant = TenantFactory()
        with pytest.raises(ValueError, match='Email is required'):
            User.objects.create_user(email='', tenant=tenant, password='pass')

    def test_create_user_no_tenant_raises(self):
        with pytest.raises(ValueError, match='Tenant is required'):
            User.objects.create_user(email='test@example.com', tenant=None, password='pass')

    def test_create_superuser(self):
        user = User.objects.create_superuser(
            email='admin@example.com',
            password='AdminPass123!',
            first_name='Admin',
            last_name='User',
        )
        assert user.is_staff is True
        assert user.is_superuser is True
        assert user.tenant.slug == 'platform'

    def test_user_str(self):
        user = UserFactory()
        assert user.email in str(user)
        assert user.tenant.name in str(user)

    def test_full_name(self):
        user = UserFactory(first_name='John', last_name='Doe')
        assert user.full_name == 'John Doe'

    def test_is_locked_when_locked(self):
        user = UserFactory(
            locked_until=timezone.now() + timedelta(minutes=30),
            failed_login_attempts=5,
        )
        assert user.is_locked is True

    def test_is_locked_when_expired(self):
        user = UserFactory(
            locked_until=timezone.now() - timedelta(minutes=1),
            failed_login_attempts=5,
        )
        assert user.is_locked is False

    def test_is_locked_when_not_locked(self):
        user = UserFactory()
        assert user.is_locked is False

    def test_unique_together_tenant_email(self):
        tenant = TenantFactory()
        UserFactory(tenant=tenant, email='same@example.com')
        with pytest.raises(Exception):
            UserFactory(tenant=tenant, email='same@example.com')

    def test_same_email_different_tenant(self):
        tenant1 = TenantFactory()
        tenant2 = TenantFactory()
        u1 = UserFactory(tenant=tenant1, email='shared@example.com')
        u2 = UserFactory(tenant=tenant2, email='shared@example.com')
        assert u1.email == u2.email
        assert u1.tenant != u2.tenant

    def test_user_soft_delete(self):
        user = UserFactory()
        user_id = user.id
        user.soft_delete()

        assert User.objects.filter(id=user_id).count() == 0
        assert User.all_objects.filter(id=user_id).count() == 1

    def test_user_default_language(self):
        user = UserFactory()
        assert user.language == 'es'
        assert user.timezone == 'America/Mexico_City'
