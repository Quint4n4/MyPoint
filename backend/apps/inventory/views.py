from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.branches.models import Branch
from apps.products.models import Product

from .models import Inventory, InventoryMovement, Transfer
from .serializers import (
    AdjustmentSerializer,
    InitialStockSerializer,
    InventoryMovementSerializer,
    InventorySerializer,
    TransferCreateSerializer,
    TransferDetailSerializer,
    TransferListSerializer,
    TransferReceiveSerializer,
)
from .services import InventoryService, TransferService


# ── Inventory Views ───────────────────────────────────────────────

class InventoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = InventorySerializer

    def get_queryset(self):
        qs = Inventory.objects.filter(
            tenant=self.request.user.tenant
        ).select_related('product', 'branch')

        branch = self.request.query_params.get('branch')
        if branch:
            qs = qs.filter(branch_id=branch)

        product = self.request.query_params.get('product')
        if product:
            qs = qs.filter(product_id=product)

        stock_status = self.request.query_params.get('stock_status')
        if stock_status == 'out_of_stock':
            qs = qs.filter(quantity__lte=0)
        elif stock_status == 'low':
            from django.db.models import F
            qs = qs.filter(
                reorder_point__isnull=False,
                quantity__gt=0,
                quantity__lte=F('reorder_point'),
            )

        return qs

    @action(detail=False, methods=['get'])
    def low_stock(self, request):
        branch_id = request.query_params.get('branch')
        items = InventoryService.get_low_stock(
            tenant=request.user.tenant, branch_id=branch_id
        )
        serializer = self.get_serializer(items, many=True)
        return Response(serializer.data)


class InitialStockView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = InitialStockSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            product = Product.objects.get(
                id=data['product_id'], tenant=request.user.tenant
            )
            branch = Branch.objects.get(
                id=data['branch_id'], tenant=request.user.tenant
            )
        except (Product.DoesNotExist, Branch.DoesNotExist):
            return Response(
                {'detail': 'Product or branch not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            inv = InventoryService.load_initial_stock(
                tenant=request.user.tenant,
                product=product,
                branch=branch,
                quantity=data['quantity'],
                user=request.user,
                unit_cost=data.get('unit_cost'),
                batch_number=data.get('batch_number', ''),
                expiry_date=data.get('expiry_date'),
            )
        except ValueError as e:
            return Response(
                {'detail': str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            InventorySerializer(inv).data,
            status=status.HTTP_201_CREATED,
        )


class AdjustStockView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, inventory_id):
        try:
            inv = Inventory.objects.get(
                id=inventory_id, tenant=request.user.tenant
            )
        except Inventory.DoesNotExist:
            return Response(
                {'detail': 'Inventory record not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = AdjustmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        inv = InventoryService.adjust_stock(
            tenant=request.user.tenant,
            product=inv.product,
            branch=inv.branch,
            new_quantity=data.get('new_quantity'),
            difference=data.get('difference'),
            reason=data['reason'],
            notes=data.get('notes', ''),
            user=request.user,
        )

        return Response(InventorySerializer(inv).data)


class MovementListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        movements = InventoryService.get_movements(
            tenant=request.user.tenant,
            product_id=request.query_params.get('product'),
            branch_id=request.query_params.get('branch'),
            movement_type=request.query_params.get('type'),
        )

        # Simple pagination
        from rest_framework.pagination import PageNumberPagination
        paginator = PageNumberPagination()
        paginator.page_size = 50
        page = paginator.paginate_queryset(movements, request)
        serializer = InventoryMovementSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


# ── Transfer Views ────────────────────────────────────────────────

class TransferViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'head', 'options']

    def get_queryset(self):
        qs = Transfer.objects.filter(
            tenant=self.request.user.tenant
        ).select_related('from_branch', 'to_branch', 'requested_by')

        transfer_status = self.request.query_params.get('status')
        if transfer_status:
            qs = qs.filter(status=transfer_status)

        branch = self.request.query_params.get('branch')
        if branch:
            from django.db.models import Q
            qs = qs.filter(
                Q(from_branch_id=branch) | Q(to_branch_id=branch)
            )

        return qs

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return TransferDetailSerializer
        return TransferListSerializer

    def create(self, request, *args, **kwargs):
        serializer = TransferCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            transfer = TransferService.create_transfer(
                tenant=request.user.tenant,
                from_branch_id=data['from_branch_id'],
                to_branch_id=data['to_branch_id'],
                items_data=data['items'],
                user=request.user,
                reason=data.get('reason', ''),
                notes=data.get('notes', ''),
            )
        except Exception as e:
            return Response(
                {'detail': str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            TransferDetailSerializer(transfer).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        transfer = self.get_object()
        try:
            transfer = TransferService.approve_transfer(transfer, request.user)
        except ValueError as e:
            return Response(
                {'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response(TransferDetailSerializer(transfer).data)

    @action(detail=True, methods=['post'])
    def ship(self, request, pk=None):
        transfer = self.get_object()
        try:
            transfer = TransferService.ship_transfer(transfer, request.user)
        except ValueError as e:
            return Response(
                {'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response(TransferDetailSerializer(transfer).data)

    @action(detail=True, methods=['post'])
    def receive(self, request, pk=None):
        transfer = self.get_object()
        serializer = TransferReceiveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            transfer = TransferService.complete_transfer(
                transfer=transfer,
                received_items=serializer.validated_data['items'],
                user=request.user,
                notes=serializer.validated_data.get('notes', ''),
            )
        except ValueError as e:
            return Response(
                {'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response(TransferDetailSerializer(transfer).data)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        transfer = self.get_object()
        try:
            transfer = TransferService.cancel_transfer(transfer, request.user)
        except ValueError as e:
            return Response(
                {'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response(TransferDetailSerializer(transfer).data)
