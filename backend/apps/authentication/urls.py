from django.urls import path

from . import views

app_name = 'authentication'

urlpatterns = [
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('refresh/', views.RefreshTokenView.as_view(), name='token-refresh'),
    path('logout/', views.LogoutView.as_view(), name='logout'),
    path('forgot-password/', views.ForgotPasswordView.as_view(), name='forgot-password'),
    path('reset-password/', views.ResetPasswordView.as_view(), name='reset-password'),
    path('change-password/', views.ChangePasswordView.as_view(), name='change-password'),
    path('verify-email/', views.VerifyEmailView.as_view(), name='verify-email'),
    path('unlock-account/', views.UnlockAccountView.as_view(), name='unlock-account'),
    path('sessions/', views.SessionListView.as_view(), name='session-list'),
    path('sessions/<uuid:session_id>/', views.SessionRevokeView.as_view(), name='session-revoke'),
]
