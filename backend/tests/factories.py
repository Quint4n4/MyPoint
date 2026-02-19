import factory
from django.utils import timezone

from apps.authentication.models import User
from apps.branches.models import Branch, TenantConfiguration
from apps.inventory.models import Inventory, InventoryMovement, Transfer, TransferItem
from apps.products.models import BranchProductPrice, Product, ProductCategory
from apps.roles.models import Permission, Role, RolePermission, UserRole
from apps.tenants.models import Tenant


class TenantFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Tenant

    name = factory.Sequence(lambda n: f'Tenant {n}')
    slug = factory.Sequence(lambda n: f'tenant-{n}')
    email = factory.LazyAttribute(lambda o: f'{o.slug}@example.com')

    class Params:
        inactive = factory.Trait(is_active=False)


class UserFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = User

    tenant = factory.SubFactory(TenantFactory)
    email = factory.Sequence(lambda n: f'user{n}@example.com')
    first_name = factory.Faker('first_name')
    last_name = factory.Faker('last_name')
    password = factory.PostGenerationMethodCall('set_password', 'TestPass123!')
    is_active = True
    email_verified = True

    class Params:
        locked = factory.Trait(
            failed_login_attempts=5,
            locked_until=factory.LazyFunction(
                lambda: timezone.now() + timezone.timedelta(minutes=30)
            ),
        )


class BranchFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Branch

    tenant = factory.SubFactory(TenantFactory)
    name = factory.Sequence(lambda n: f'Branch {n}')
    code = factory.Sequence(lambda n: f'SUC-{n:03d}')
    address = factory.Faker('address')
    city = factory.Faker('city')
    state = factory.Faker('state')
    is_active = True

    class Params:
        main = factory.Trait(is_main=True)


class TenantConfigurationFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = TenantConfiguration

    tenant = factory.SubFactory(TenantFactory)


class RoleFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Role

    name = factory.Sequence(lambda n: f'role_{n}')
    display_name = factory.Sequence(lambda n: f'Role {n}')
    description = ''
    hierarchy_level = 5
    is_system_role = True


class PermissionFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Permission

    name = factory.Sequence(lambda n: f'resource:action_{n}')
    category = 'test'
    display_name = factory.Sequence(lambda n: f'Permission {n}')
    risk_level = 'low'


class RolePermissionFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = RolePermission

    role = factory.SubFactory(RoleFactory)
    permission = factory.SubFactory(PermissionFactory)


class UserRoleFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = UserRole

    user = factory.SubFactory(UserFactory)
    role = factory.SubFactory(RoleFactory)
    all_branches = True
    is_active = True


class ProductCategoryFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = ProductCategory

    tenant = factory.SubFactory(TenantFactory)
    name = factory.Sequence(lambda n: f'Category {n}')
    slug = factory.Sequence(lambda n: f'category-{n}')
    is_active = True


class ProductFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Product

    tenant = factory.SubFactory(TenantFactory)
    name = factory.Sequence(lambda n: f'Product {n}')
    sku = factory.Sequence(lambda n: f'PRD-{n:05d}')
    base_price = factory.Faker(
        'pydecimal', left_digits=3, right_digits=2, positive=True
    )
    is_active = True

    class Params:
        service = factory.Trait(
            product_type='service',
            requires_inventory=False,
        )


class BranchProductPriceFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = BranchProductPrice

    product = factory.SubFactory(ProductFactory)
    branch = factory.SubFactory(BranchFactory)
    price = factory.Faker(
        'pydecimal', left_digits=3, right_digits=2, positive=True
    )
    is_active = True


class InventoryFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Inventory

    tenant = factory.SubFactory(TenantFactory)
    product = factory.SubFactory(ProductFactory)
    branch = factory.SubFactory(BranchFactory)
    quantity = 100
    reserved_quantity = 0


class TransferFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Transfer

    tenant = factory.SubFactory(TenantFactory)
    transfer_number = factory.Sequence(lambda n: f'TRF-202602-{n:04d}')
    from_branch = factory.SubFactory(BranchFactory)
    to_branch = factory.SubFactory(BranchFactory)
    status = 'pending'
    requested_by = factory.SubFactory(UserFactory)


class TransferItemFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = TransferItem

    transfer = factory.SubFactory(TransferFactory)
    product = factory.SubFactory(ProductFactory)
    quantity_requested = 10
