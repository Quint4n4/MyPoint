from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.roles.models import UserRole
from apps.roles.serializers import AssignRoleSerializer, UserRoleSerializer

from .serializers import (
    UserCreateSerializer,
    UserDetailSerializer,
    UserListSerializer,
    UserUpdateSerializer,
)
from .services import UserService

User = get_user_model()


class UserViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return User.objects.filter(
            tenant=self.request.user.tenant,
        ).order_by('first_name', 'last_name')

    def get_serializer_class(self):
        if self.action == 'list':
            return UserListSerializer
        if self.action == 'create':
            return UserCreateSerializer
        if self.action in ('update', 'partial_update'):
            return UserUpdateSerializer
        return UserDetailSerializer

    def create(self, request, *args, **kwargs):
        serializer = UserCreateSerializer(
            data=request.data, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)

        user, temp_password = UserService.create_user(
            tenant=request.user.tenant,
            data=serializer.validated_data,
            created_by=request.user,
        )

        return Response({
            'message': 'User created successfully.',
            'user': UserDetailSerializer(user).data,
            'temporary_password': temp_password,
        }, status=status.HTTP_201_CREATED)

    def perform_destroy(self, instance):
        # Prevent deleting yourself
        if instance.id == self.request.user.id:
            return
        UserService.deactivate_user(instance)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.id == request.user.id:
            return Response(
                {'error': 'You cannot deactivate your own account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        self.perform_destroy(instance)
        return Response(
            {'message': 'User deactivated successfully.'},
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['get'])
    def roles(self, request, pk=None):
        user = self.get_object()
        user_roles = UserRole.objects.filter(
            user=user, is_active=True
        ).select_related('role')
        serializer = UserRoleSerializer(user_roles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='roles/assign')
    def assign_role(self, request, pk=None):
        user = self.get_object()
        serializer = AssignRoleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user_role, error = UserService.assign_role(
            user=user,
            role_id=serializer.validated_data['role_id'],
            all_branches=serializer.validated_data.get('all_branches', False),
            branch_ids=serializer.validated_data.get('branch_ids', []),
            assigned_by=request.user,
        )

        if error == 'role_not_found':
            return Response(
                {'error': 'Role not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            UserRoleSerializer(user_role).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['delete'], url_path='roles/(?P<role_id>[^/.]+)')
    def remove_role(self, request, pk=None, role_id=None):
        user = self.get_object()
        success = UserService.remove_role(user, role_id)

        if not success:
            return Response(
                {'error': 'Role assignment not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({'message': 'Role removed successfully.'})

    @action(detail=True, methods=['get'])
    def permissions(self, request, pk=None):
        user = self.get_object()
        perms = UserService.get_user_permissions(user)
        return Response({'permissions': perms})

    @action(detail=False, methods=['get'])
    def me(self, request):
        serializer = UserDetailSerializer(request.user)
        return Response(serializer.data)
