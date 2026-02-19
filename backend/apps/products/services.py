from django.db import transaction
from django.db.models import Q

from .models import BranchProductPrice, Product, ProductCategory


class CategoryService:
    @staticmethod
    def deactivate_with_children(category):
        category.is_active = False
        category.save(update_fields=['is_active'])
        for child in category.children.filter(is_active=True):
            CategoryService.deactivate_with_children(child)

    @staticmethod
    def can_delete(category):
        if category.products.filter(deleted_at__isnull=True).exists():
            return False, 'Cannot delete a category that has products assigned.'
        return True, ''


class ProductService:
    @staticmethod
    @transaction.atomic
    def create_product(tenant, data):
        sku = data.pop('sku', '') or Product.generate_sku()
        # Service products don't require inventory
        if data.get('product_type') == 'service':
            data['requires_inventory'] = False

        product = Product.objects.create(tenant=tenant, sku=sku, **data)
        return product

    @staticmethod
    def set_branch_price(product, branch, price, cost_price=None, valid_until=None):
        # Deactivate previous active price for this branch
        BranchProductPrice.objects.filter(
            product=product, branch=branch, is_active=True
        ).update(is_active=False)

        return BranchProductPrice.objects.create(
            product=product,
            branch=branch,
            price=price,
            cost_price=cost_price,
            valid_until=valid_until,
        )

    @staticmethod
    def get_price_for_branch(product, branch):
        branch_price = BranchProductPrice.objects.filter(
            product=product, branch=branch, is_active=True
        ).first()
        if branch_price:
            return branch_price.price
        return product.base_price

    @staticmethod
    def search_products(tenant, query, category_id=None, is_active=None):
        qs = Product.objects.filter(tenant=tenant)

        if query:
            qs = qs.filter(
                Q(name__icontains=query)
                | Q(sku__icontains=query)
                | Q(barcode__icontains=query)
            )

        if category_id:
            qs = qs.filter(category_id=category_id)

        if is_active is not None:
            qs = qs.filter(is_active=is_active)

        return qs.distinct()
