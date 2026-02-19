from django.urls import path

from . import views

app_name = 'roles'

urlpatterns = [
    path('', views.RoleListView.as_view(), name='role-list'),
    path('<uuid:pk>/', views.RoleDetailView.as_view(), name='role-detail'),
    path('permissions/', views.PermissionListView.as_view(), name='permission-list'),
]
