from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Permission, Role
from .serializers import (
    PermissionSerializer,
    RoleDetailSerializer,
    RoleListSerializer,
)


class RoleListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = RoleListSerializer
    queryset = Role.objects.all()
    pagination_class = None


class RoleDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = RoleDetailSerializer
    queryset = Role.objects.all()


class PermissionListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = PermissionSerializer
    queryset = Permission.objects.all()
    pagination_class = None
