from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

app_name = 'inventory'

router = DefaultRouter()
router.register('stock', views.InventoryViewSet, basename='inventory')
router.register('transfers', views.TransferViewSet, basename='transfer')

urlpatterns = [
    path('initial-stock/', views.InitialStockView.as_view(), name='initial-stock'),
    path(
        'adjust/<uuid:inventory_id>/',
        views.AdjustStockView.as_view(),
        name='adjust-stock',
    ),
    path('movements/', views.MovementListView.as_view(), name='movement-list'),
    path('', include(router.urls)),
]
