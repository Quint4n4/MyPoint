from django.conf import settings as django_settings
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from .models import UserSession
from .serializers import (
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    LoginSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UnlockAccountSerializer,
    UserSessionSerializer,
    VerifyEmailSerializer,
)
from .services import AuthService
from .throttles import LoginRateThrottle
from .utils import get_client_ip

REFRESH_COOKIE_NAME = 'refresh_token'
REFRESH_COOKIE_PATH = '/api/auth'


def _refresh_token_max_age_seconds():
    return int(
        django_settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds()
    )


def _set_refresh_cookie(response, refresh_token_string, request):
    """Set httpOnly cookie with refresh token on response."""
    max_age = _refresh_token_max_age_seconds()
    response.set_cookie(
        REFRESH_COOKIE_NAME,
        refresh_token_string,
        max_age=max_age,
        path=REFRESH_COOKIE_PATH,
        secure=request.is_secure(),
        httponly=True,
        samesite='Lax',
    )


def _clear_refresh_cookie(response, request):
    """Clear the refresh token cookie."""
    response.delete_cookie(
        REFRESH_COOKIE_NAME,
        path=REFRESH_COOKIE_PATH,
        samesite='Lax',
    )


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        tenant, user = AuthService.register_tenant_and_user(serializer.validated_data)

        refresh = RefreshToken.for_user(user)
        ip = get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')
        AuthService.create_session(user, refresh, ip, user_agent)

        response = Response({
            'message': 'Registration successful',
            'tokens': {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            },
            'user': {
                'id': str(user.id),
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
            },
            'tenant': {
                'id': str(tenant.id),
                'name': tenant.name,
                'slug': tenant.slug,
            },
        }, status=status.HTTP_201_CREATED)
        _set_refresh_cookie(response, str(refresh), request)
        return response


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        ip = get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')

        user, error = AuthService.authenticate_user(
            email=serializer.validated_data['email'],
            password=serializer.validated_data['password'],
            ip=ip,
            user_agent=user_agent,
        )

        if error == 'account_locked':
            return Response(
                {'error': 'Account is temporarily locked. Please try again later.'},
                status=status.HTTP_423_LOCKED,
            )

        if error:
            return Response(
                {'error': 'Invalid email or password.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        refresh = RefreshToken.for_user(user)
        AuthService.create_session(user, refresh, ip, user_agent)

        response = Response({
            'tokens': {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            },
            'user': {
                'id': str(user.id),
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'tenant_id': str(user.tenant_id),
            },
        })
        _set_refresh_cookie(response, str(refresh), request)
        return response


class RefreshTokenView(TokenRefreshView):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        # Prefer refresh token from cookie (secure), fallback to body
        refresh_string = request.COOKIES.get(REFRESH_COOKIE_NAME) or request.data.get('refresh')
        if not refresh_string:
            return Response(
                {'detail': 'Refresh token missing.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        serializer = self.get_serializer(data={'refresh': refresh_string})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as e:
            raise InvalidToken(str(e)) from e
        data = serializer.validated_data
        response = Response(data, status=status.HTTP_200_OK)
        if 'refresh' in data:
            _set_refresh_cookie(response, data['refresh'], request)
        return response


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        # Accept refresh from cookie (preferred) or body
        refresh_token = request.COOKIES.get(REFRESH_COOKIE_NAME) or request.data.get('refresh')
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
            # Revoke session by refresh token (user may be anonymous when using cookie)
            UserSession.objects.filter(
                refresh_token=refresh_token,
                revoked=False,
            ).update(
                revoked=True,
                is_active=False,
            )

        response = Response({'message': 'Logged out successfully.'})
        _clear_refresh_cookie(response, request)
        return response


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Always return 200 to prevent email enumeration
        AuthService.request_password_reset(serializer.validated_data['email'])

        return Response({
            'message': 'If an account with that email exists, a password reset link has been sent.',
        })


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        success, error = AuthService.reset_password(
            token=serializer.validated_data['token'],
            new_password=serializer.validated_data['new_password'],
        )

        if not success:
            return Response(
                {'error': 'Invalid or expired token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({'message': 'Password has been reset successfully.'})


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        success, error = AuthService.change_password(
            user=request.user,
            old_password=serializer.validated_data['old_password'],
            new_password=serializer.validated_data['new_password'],
        )

        if not success:
            return Response(
                {'error': 'Current password is incorrect.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({'message': 'Password changed successfully.'})


class VerifyEmailView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        success = AuthService.verify_email(serializer.validated_data['token'])

        if not success:
            return Response(
                {'error': 'Invalid or expired token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({'message': 'Email verified successfully.'})


class UnlockAccountView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UnlockAccountSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        success = AuthService.unlock_account(serializer.validated_data['token'])

        if not success:
            return Response(
                {'error': 'Invalid or expired token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({'message': 'Account unlocked successfully.'})


class SessionListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserSessionSerializer

    def get_queryset(self):
        return UserSession.objects.filter(
            user=self.request.user,
            revoked=False,
        )


class SessionRevokeView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, session_id):
        success = AuthService.revoke_session(session_id, request.user)

        if not success:
            return Response(
                {'error': 'Session not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({'message': 'Session revoked successfully.'})
