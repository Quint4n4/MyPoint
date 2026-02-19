import pytest

from apps.branches.models import Branch
from tests.factories import BranchFactory, TenantFactory


@pytest.mark.django_db
class TestBranchModel:
    def test_create_branch(self):
        branch = BranchFactory(name='Main Store', code='SUC-001')
        assert branch.name == 'Main Store'
        assert branch.code == 'SUC-001'
        assert branch.is_active is True
        assert branch.country == 'MX'
        assert branch.currency == 'MXN'

    def test_branch_str(self):
        branch = BranchFactory(name='Store A')
        assert 'Store A' in str(branch)
        assert branch.tenant.name in str(branch)

    def test_branch_soft_delete(self):
        branch = BranchFactory()
        branch_id = branch.id
        branch.soft_delete()

        assert Branch.objects.filter(id=branch_id).count() == 0
        assert Branch.all_objects.filter(id=branch_id).count() == 1

    def test_branch_restore(self):
        branch = BranchFactory()
        branch.soft_delete()
        branch.restore()
        assert Branch.objects.filter(id=branch.id).count() == 1

    def test_unique_code_per_tenant(self):
        tenant = TenantFactory()
        BranchFactory(tenant=tenant, code='SUC-001')
        with pytest.raises(Exception):
            BranchFactory(tenant=tenant, code='SUC-001')

    def test_same_code_different_tenant(self):
        t1 = TenantFactory()
        t2 = TenantFactory()
        b1 = BranchFactory(tenant=t1, code='SUC-001')
        b2 = BranchFactory(tenant=t2, code='SUC-001')
        assert b1.code == b2.code
        assert b1.tenant != b2.tenant

    def test_branch_default_values(self):
        branch = BranchFactory()
        assert branch.is_main is False
        assert branch.timezone == 'America/Mexico_City'
        assert branch.settings == {}

    def test_branch_timestamps(self):
        branch = BranchFactory()
        assert branch.created_at is not None
        assert branch.updated_at is not None
