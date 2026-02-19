import uuid

from django.db import models

from apps.common.models import SoftDeleteModel
from apps.tenants.models import Tenant


class Branch(SoftDeleteModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.CASCADE,
        related_name='branches',
    )
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=50)
    email = models.EmailField(blank=True, default='')
    phone = models.CharField(max_length=20, blank=True, default='')
    address = models.TextField()
    city = models.CharField(max_length=100, blank=True, default='')
    state = models.CharField(max_length=100, blank=True, default='')
    country = models.CharField(max_length=2, default='MX')
    postal_code = models.CharField(max_length=10, blank=True, default='')
    latitude = models.DecimalField(
        max_digits=10, decimal_places=8, null=True, blank=True
    )
    longitude = models.DecimalField(
        max_digits=11, decimal_places=8, null=True, blank=True
    )
    timezone = models.CharField(max_length=50, default='America/Mexico_City')
    currency = models.CharField(max_length=3, default='MXN')
    is_active = models.BooleanField(default=True)
    is_main = models.BooleanField(default=False)
    settings = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'branches'
        unique_together = [('tenant', 'code')]
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.tenant.name})'


class TenantConfiguration(models.Model):
    class BusinessType(models.TextChoices):
        RETAIL = 'retail', 'Retail'
        SERVICE = 'service', 'Service'
        FOOD = 'food', 'Food'
        MIXED = 'mixed', 'Mixed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.OneToOneField(
        Tenant,
        on_delete=models.CASCADE,
        related_name='configuration',
    )
    business_type = models.CharField(
        max_length=50,
        choices=BusinessType.choices,
        default=BusinessType.RETAIL,
    )
    business_industry = models.CharField(max_length=100, blank=True, default='')

    # Feature toggles
    enable_inventory = models.BooleanField(default=True)
    enable_customers = models.BooleanField(default=True)
    enable_appointments = models.BooleanField(default=False)
    enable_recipes = models.BooleanField(default=False)
    enable_serial_numbers = models.BooleanField(default=False)
    enable_expiry_dates = models.BooleanField(default=False)
    enable_batch_tracking = models.BooleanField(default=False)
    enable_multi_currency = models.BooleanField(default=False)

    # Tax
    default_tax_rate = models.DecimalField(
        max_digits=5, decimal_places=2, default=0.00
    )
    tax_included_in_price = models.BooleanField(default=True)

    # Ticket/receipt
    ticket_header = models.TextField(blank=True, default='')
    ticket_footer = models.TextField(blank=True, default='')
    print_ticket_automatically = models.BooleanField(default=True)

    # Currency & format
    currency = models.CharField(max_length=3, default='MXN')
    date_format = models.CharField(max_length=20, default='DD/MM/YYYY')
    time_format = models.CharField(max_length=20, default='HH:mm')

    # Inventory
    low_stock_threshold = models.IntegerField(default=10)
    enable_negative_inventory = models.BooleanField(default=False)

    # Extra
    custom_settings = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tenant_configuration'

    def __str__(self):
        return f'Config: {self.tenant.name}'
