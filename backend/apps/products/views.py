from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import BranchProductPrice, Product, ProductCategory
from .serializers import (
    BranchProductPriceCreateSerializer,
    BranchProductPriceSerializer,
    CategoryCreateSerializer,
    CategoryListSerializer,
    CategoryTreeSerializer,
    ProductCreateSerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    ProductUpdateSerializer,
)
from .services import CategoryService, ProductService


# ── Category Views ────────────────────────────────────────────────

class CategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ProductCategory.objects.filter(
            tenant=self.request.user.tenant
        )

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return CategoryCreateSerializer
        return CategoryListSerializer

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.user.tenant)

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        can_delete, reason = CategoryService.can_delete(category)
        if not can_delete:
            return Response(
                {'detail': reason}, status=status.HTTP_400_BAD_REQUEST
            )
        category.soft_delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=['get'])
    def tree(self, request):
        roots = self.get_queryset().filter(parent__isnull=True)
        serializer = CategoryTreeSerializer(roots, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def deactivate(self, request, pk=None):
        category = self.get_object()
        CategoryService.deactivate_with_children(category)
        return Response({'detail': 'Category and children deactivated.'})


# ── Product Views ─────────────────────────────────────────────────

class ProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Product.objects.filter(tenant=self.request.user.tenant)

        # Search
        search = self.request.query_params.get('search')
        if search:
            from django.db.models import Q
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(sku__icontains=search)
                | Q(barcode__icontains=search)
            )

        # Filters
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category_id=category)

        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            qs = qs.filter(is_active=is_active.lower() == 'true')

        product_type = self.request.query_params.get('product_type')
        if product_type:
            qs = qs.filter(product_type=product_type)

        return qs.select_related('category')

    def get_serializer_class(self):
        if self.action == 'create':
            return ProductCreateSerializer
        if self.action in ('update', 'partial_update'):
            return ProductUpdateSerializer
        if self.action == 'retrieve':
            return ProductDetailSerializer
        return ProductListSerializer

    def perform_create(self, serializer):
        data = serializer.validated_data.copy()
        product = ProductService.create_product(
            tenant=self.request.user.tenant, data=data
        )
        serializer.instance = product

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        product.soft_delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    # Branch pricing endpoints
    @action(detail=True, methods=['get'])
    def prices(self, request, pk=None):
        product = self.get_object()
        prices = BranchProductPrice.objects.filter(
            product=product, is_active=True
        ).select_related('branch')
        serializer = BranchProductPriceSerializer(prices, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='prices/set')
    def set_price(self, request, pk=None):
        product = self.get_object()
        serializer = BranchProductPriceCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        price_obj = ProductService.set_branch_price(
            product=product,
            branch=serializer.validated_data['branch'],
            price=serializer.validated_data['price'],
            cost_price=serializer.validated_data.get('cost_price'),
            valid_until=serializer.validated_data.get('valid_until'),
        )
        return Response(
            BranchProductPriceSerializer(price_obj).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=['get'])
    def search(self, request):
        query = request.query_params.get('q', '')
        if len(query) < 2:
            return Response([])

        products = ProductService.search_products(
            tenant=request.user.tenant,
            query=query,
            category_id=request.query_params.get('category'),
            is_active=True,
        )
        serializer = ProductListSerializer(products[:20], many=True)
        return Response(serializer.data)
