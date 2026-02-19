from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Branch, TenantConfiguration
from .serializers import (
    BranchCreateSerializer,
    BranchSerializer,
    TenantConfigurationSerializer,
)


class BranchViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = BranchSerializer

    def get_queryset(self):
        return Branch.objects.filter(tenant=self.request.user.tenant)

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return BranchCreateSerializer
        return BranchSerializer

    def perform_create(self, serializer):
        tenant = self.request.user.tenant
        # If this is the first branch, mark it as main
        is_first = not Branch.objects.filter(tenant=tenant).exists()
        serializer.save(
            tenant=tenant,
            is_main=is_first or serializer.validated_data.get('is_main', False),
        )

    def perform_update(self, serializer):
        serializer.save()

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=True, methods=['post'])
    def set_main(self, request, pk=None):
        branch = self.get_object()
        tenant = request.user.tenant
        # Unset current main
        Branch.objects.filter(tenant=tenant, is_main=True).update(is_main=False)
        branch.is_main = True
        branch.save(update_fields=['is_main'])
        return Response(BranchSerializer(branch).data)


class TenantConfigurationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        config, _ = TenantConfiguration.objects.get_or_create(
            tenant=request.user.tenant,
        )
        serializer = TenantConfigurationSerializer(config)
        return Response(serializer.data)

    def put(self, request):
        config, _ = TenantConfiguration.objects.get_or_create(
            tenant=request.user.tenant,
        )
        serializer = TenantConfigurationSerializer(
            config, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
