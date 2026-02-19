from django.urls import path, include
from rest_framework.routers import DefaultRouter

from . import views

app_name = 'branches'

router = DefaultRouter()
router.register('', views.BranchViewSet, basename='branch')

urlpatterns = [
    path('config/', views.TenantConfigurationView.as_view(), name='tenant-config'),
    path('', include(router.urls)),
]
