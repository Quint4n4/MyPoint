import pytest

from apps.tenants.models import Tenant
from tests.factories import TenantFactory


@pytest.mark.django_db
class TestTenantModel:
    def test_create_tenant(self):
        tenant = TenantFactory(name='My Store', slug='my-store')
        assert tenant.name == 'My Store'
        assert tenant.slug == 'my-store'
        assert tenant.is_active is True
        assert tenant.subscription_status == 'trial'
        assert tenant.country == 'MX'

    def test_tenant_str(self):
        tenant = TenantFactory(name='Test Tenant')
        assert str(tenant) == 'Test Tenant'

    def test_tenant_soft_delete(self):
        tenant = TenantFactory()
        tenant_id = tenant.id
        tenant.soft_delete()

        assert Tenant.objects.filter(id=tenant_id).count() == 0
        assert Tenant.all_objects.filter(id=tenant_id).count() == 1

    def test_tenant_restore(self):
        tenant = TenantFactory()
        tenant.soft_delete()
        tenant.restore()

        assert Tenant.objects.filter(id=tenant.id).count() == 1
        assert tenant.deleted_at is None

    def test_tenant_unique_slug(self):
        TenantFactory(slug='unique-slug')
        with pytest.raises(Exception):
            TenantFactory(slug='unique-slug')

    def test_tenant_default_values(self):
        tenant = TenantFactory()
        assert tenant.primary_color == '#3B82F6'
        assert tenant.onboarding_completed is False
        assert tenant.settings == {}

    def test_tenant_subscription_choices(self):
        tenant = TenantFactory()
        tenant.subscription_status = 'active'
        tenant.save()
        tenant.refresh_from_db()
        assert tenant.subscription_status == 'active'

    def test_tenant_timestamps(self):
        tenant = TenantFactory()
        assert tenant.created_at is not None
        assert tenant.updated_at is not None
