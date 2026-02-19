from rest_framework import serializers

from .models import BranchProductPrice, Product, ProductCategory


# ── Category Serializers ──────────────────────────────────────────

class CategoryListSerializer(serializers.ModelSerializer):
    children_count = serializers.SerializerMethodField()

    class Meta:
        model = ProductCategory
        fields = [
            'id', 'parent', 'name', 'slug', 'description',
            'display_order', 'icon', 'color', 'image_url',
            'is_active', 'children_count',
        ]

    def get_children_count(self, obj):
        return obj.children.filter(deleted_at__isnull=True).count()


class CategoryTreeSerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()

    class Meta:
        model = ProductCategory
        fields = [
            'id', 'name', 'slug', 'icon', 'color',
            'display_order', 'is_active', 'children',
        ]

    def get_children(self, obj):
        children = obj.children.filter(deleted_at__isnull=True).order_by(
            'display_order', 'name'
        )
        return CategoryTreeSerializer(children, many=True).data


class CategoryCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductCategory
        fields = [
            'name', 'parent', 'description',
            'display_order', 'icon', 'color', 'image_url',
        ]

    def validate_parent(self, value):
        if value is None:
            return value
        # Max 3 levels
        if value.depth >= 2:
            raise serializers.ValidationError(
                'Maximum category depth is 3 levels.'
            )
        return value

    def validate_name(self, value):
        tenant = self.context['request'].user.tenant
        qs = ProductCategory.objects.filter(tenant=tenant, name=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'A category with this name already exists.'
            )
        return value


# ── Product Serializers ───────────────────────────────────────────

class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source='category.name', read_only=True, default=None
    )

    class Meta:
        model = Product
        fields = [
            'id', 'sku', 'barcode', 'name', 'product_type',
            'base_price', 'cost_price', 'is_active', 'is_featured',
            'primary_image_url', 'category', 'category_name',
            'requires_inventory', 'unit_of_measure',
        ]


class ProductDetailSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source='category.name', read_only=True, default=None
    )
    branch_prices = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'sku', 'barcode', 'name', 'description',
            'product_type', 'base_price', 'cost_price',
            'compare_at_price', 'tax_rate', 'tax_included',
            'requires_inventory', 'unit_of_measure',
            'min_stock_level', 'max_stock_level', 'reorder_point',
            'is_serialized', 'has_expiry_date', 'track_batches',
            'images', 'primary_image_url',
            'is_active', 'is_featured', 'custom_fields',
            'category', 'category_name', 'branch_prices',
            'created_at', 'updated_at',
        ]

    def get_branch_prices(self, obj):
        prices = obj.branch_prices.filter(is_active=True)
        return BranchProductPriceSerializer(prices, many=True).data


class ProductCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            'name', 'sku', 'barcode', 'description', 'category',
            'product_type', 'base_price', 'cost_price',
            'compare_at_price', 'tax_rate', 'tax_included',
            'requires_inventory', 'unit_of_measure',
            'min_stock_level', 'max_stock_level', 'reorder_point',
            'is_serialized', 'has_expiry_date', 'track_batches',
            'images', 'primary_image_url',
            'is_active', 'is_featured', 'custom_fields',
        ]
        extra_kwargs = {
            'sku': {'required': False, 'allow_blank': True},
        }

    def validate_sku(self, value):
        if not value:
            return value
        tenant = self.context['request'].user.tenant
        qs = Product.objects.filter(tenant=tenant, sku=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'A product with this SKU already exists in your business.'
            )
        return value

    def validate_barcode(self, value):
        if not value:
            return value
        tenant = self.context['request'].user.tenant
        qs = Product.objects.filter(tenant=tenant, barcode=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'A product with this barcode already exists.'
            )
        return value


class ProductUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            'name', 'barcode', 'description', 'category',
            'product_type', 'base_price', 'cost_price',
            'compare_at_price', 'tax_rate', 'tax_included',
            'requires_inventory', 'unit_of_measure',
            'min_stock_level', 'max_stock_level', 'reorder_point',
            'is_serialized', 'has_expiry_date', 'track_batches',
            'images', 'primary_image_url',
            'is_active', 'is_featured', 'custom_fields',
        ]

    def validate_barcode(self, value):
        if not value:
            return value
        tenant = self.context['request'].user.tenant
        qs = Product.objects.filter(tenant=tenant, barcode=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'A product with this barcode already exists.'
            )
        return value


# ── Branch Price Serializers ──────────────────────────────────────

class BranchProductPriceSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(
        source='branch.name', read_only=True
    )

    class Meta:
        model = BranchProductPrice
        fields = [
            'id', 'branch', 'branch_name', 'price', 'cost_price',
            'valid_from', 'valid_until', 'is_active',
        ]


class BranchProductPriceCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = BranchProductPrice
        fields = ['branch', 'price', 'cost_price', 'valid_until']
