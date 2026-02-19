from django.contrib import admin

from .models import BranchProductPrice, Product, ProductCategory


@admin.register(ProductCategory)
class ProductCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'tenant', 'parent', 'is_active', 'display_order')
    list_filter = ('is_active',)
    search_fields = ('name', 'slug')
    readonly_fields = ('id', 'created_at', 'updated_at')


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        'name', 'sku', 'tenant', 'category', 'base_price',
        'product_type', 'is_active',
    )
    list_filter = ('is_active', 'product_type', 'requires_inventory')
    search_fields = ('name', 'sku', 'barcode')
    readonly_fields = ('id', 'created_at', 'updated_at')


@admin.register(BranchProductPrice)
class BranchProductPriceAdmin(admin.ModelAdmin):
    list_display = ('product', 'branch', 'price', 'is_active')
    list_filter = ('is_active',)
    readonly_fields = ('id', 'created_at', 'updated_at')
