import uuid

from django.conf import settings
from django.db import models
from django.utils.text import slugify

from apps.common.models import SoftDeleteModel, TimeStampedModel
from apps.tenants.models import Tenant


class ProductCategory(SoftDeleteModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(
        Tenant, on_delete=models.CASCADE, related_name='product_categories'
    )
    parent = models.ForeignKey(
        'self',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='children',
    )

    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255)
    description = models.TextField(blank=True, default='')

    display_order = models.IntegerField(default=0)
    icon = models.CharField(max_length=50, blank=True, default='')
    color = models.CharField(max_length=7, blank=True, default='')
    image_url = models.URLField(max_length=500, blank=True, default='')

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'product_categories'
        unique_together = [('tenant', 'slug')]
        ordering = ['display_order', 'name']
        verbose_name_plural = 'product categories'

    def __str__(self):
        return f'{self.name} ({self.tenant.name})'

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
            # Ensure uniqueness within tenant
            base_slug = self.slug
            counter = 1
            while ProductCategory.all_objects.filter(
                tenant=self.tenant, slug=self.slug
            ).exclude(pk=self.pk).exists():
                self.slug = f'{base_slug}-{counter}'
                counter += 1
        super().save(*args, **kwargs)

    @property
    def depth(self):
        level = 0
        parent = self.parent
        while parent:
            level += 1
            parent = parent.parent
        return level


class ProductType(models.TextChoices):
    PHYSICAL = 'physical', 'Physical'
    SERVICE = 'service', 'Service'
    DIGITAL = 'digital', 'Digital'


class UnitOfMeasure(models.TextChoices):
    UNIT = 'unit', 'Unit'
    KG = 'kg', 'Kilogram'
    G = 'g', 'Gram'
    LITER = 'liter', 'Liter'
    ML = 'ml', 'Milliliter'
    METER = 'meter', 'Meter'
    CM = 'cm', 'Centimeter'
    HOUR = 'hour', 'Hour'
    SERVICE = 'service', 'Service'


class Product(SoftDeleteModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(
        Tenant, on_delete=models.CASCADE, related_name='products'
    )
    category = models.ForeignKey(
        ProductCategory,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='products',
    )

    # Identification
    sku = models.CharField(max_length=50)
    barcode = models.CharField(max_length=100, blank=True, default='')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')

    # Type
    product_type = models.CharField(
        max_length=20,
        choices=ProductType.choices,
        default=ProductType.PHYSICAL,
    )

    # Pricing
    base_price = models.DecimalField(max_digits=12, decimal_places=2)
    cost_price = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )
    compare_at_price = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )

    # Tax
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    tax_included = models.BooleanField(default=True)

    # Inventory control
    requires_inventory = models.BooleanField(default=True)
    unit_of_measure = models.CharField(
        max_length=20,
        choices=UnitOfMeasure.choices,
        default=UnitOfMeasure.UNIT,
    )

    # Stock levels
    min_stock_level = models.IntegerField(default=0)
    max_stock_level = models.IntegerField(null=True, blank=True)
    reorder_point = models.IntegerField(null=True, blank=True)

    # Special features
    is_serialized = models.BooleanField(default=False)
    has_expiry_date = models.BooleanField(default=False)
    track_batches = models.BooleanField(default=False)

    # Images
    images = models.JSONField(default=list, blank=True)
    primary_image_url = models.URLField(max_length=500, blank=True, default='')

    # State
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)

    # Custom fields
    custom_fields = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'products'
        unique_together = [('tenant', 'sku')]
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.sku})'

    @staticmethod
    def generate_sku():
        import time
        import random
        return f'PRD-{int(time.time())}-{random.randint(100, 999)}'


class BranchProductPrice(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name='branch_prices'
    )
    branch = models.ForeignKey(
        'branches.Branch', on_delete=models.CASCADE, related_name='product_prices'
    )

    price = models.DecimalField(max_digits=12, decimal_places=2)
    cost_price = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )

    valid_from = models.DateTimeField(auto_now_add=True)
    valid_until = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'branch_product_prices'
        ordering = ['-valid_from']

    def __str__(self):
        return f'{self.product.name} @ {self.branch.name}: ${self.price}'
