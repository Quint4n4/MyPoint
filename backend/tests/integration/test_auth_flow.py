import pytest
from django.urls import reverse
from rest_framework import status

from apps.authentication.models import FailedLoginAttempt, PasswordResetToken, User
from apps.authentication.services import AuthService
from apps.authentication.views import REFRESH_COOKIE_NAME
from tests.factories import TenantFactory, UserFactory


@pytest.mark.django_db
@pytest.mark.integration
class TestRegistrationFlow:
    def test_register_creates_tenant_and_user(self, api_client):
        data = {
            'tenant_name': 'New Store',
            'email': 'owner@newstore.com',
            'password': 'SecurePass123!',
            'first_name': 'John',
            'last_name': 'Doe',
        }
        response = api_client.post(
            reverse('authentication:register'), data, format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert 'tokens' in response.data
        assert 'access' in response.data['tokens']
        assert 'refresh' in response.data['tokens']
        assert response.data['user']['email'] == 'owner@newstore.com'
        assert response.data['tenant']['name'] == 'New Store'
        assert REFRESH_COOKIE_NAME in response.cookies

    def test_register_with_invalid_data(self, api_client):
        data = {'tenant_name': 'Store'}
        response = api_client.post(
            reverse('authentication:register'), data, format='json'
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
@pytest.mark.integration
class TestLoginFlow:
    def test_login_success(self, api_client):
        UserFactory(email='login@example.com')
        response = api_client.post(
            reverse('authentication:login'),
            {'email': 'login@example.com', 'password': 'TestPass123!'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        assert 'tokens' in response.data
        assert REFRESH_COOKIE_NAME in response.cookies

    def test_login_wrong_password(self, api_client):
        UserFactory(email='login@example.com')
        response = api_client.post(
            reverse('authentication:login'),
            {'email': 'login@example.com', 'password': 'WrongPass!'},
            format='json',
        )
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_nonexistent_user(self, api_client):
        response = api_client.post(
            reverse('authentication:login'),
            {'email': 'nobody@example.com', 'password': 'SomePass!'},
            format='json',
        )
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_locked_account(self, api_client):
        from datetime import timedelta
        from django.utils import timezone

        UserFactory(
            email='locked@example.com',
            locked_until=timezone.now() + timedelta(minutes=30),
            failed_login_attempts=5,
        )
        response = api_client.post(
            reverse('authentication:login'),
            {'email': 'locked@example.com', 'password': 'TestPass123!'},
            format='json',
        )
        assert response.status_code == status.HTTP_423_LOCKED


@pytest.mark.django_db
@pytest.mark.integration
class TestFullAuthFlow:
    def test_register_login_refresh_logout(self, api_client):
        # Register
        register_data = {
            'tenant_name': 'Flow Store',
            'email': 'flow@example.com',
            'password': 'FlowPass123!',
            'first_name': 'Flow',
            'last_name': 'User',
        }
        register_response = api_client.post(
            reverse('authentication:register'), register_data, format='json'
        )
        assert register_response.status_code == status.HTTP_201_CREATED
        tokens = register_response.data['tokens']

        # Login
        login_response = api_client.post(
            reverse('authentication:login'),
            {'email': 'flow@example.com', 'password': 'FlowPass123!'},
            format='json',
        )
        assert login_response.status_code == status.HTTP_200_OK
        tokens = login_response.data['tokens']

        # Refresh
        refresh_response = api_client.post(
            reverse('authentication:token-refresh'),
            {'refresh': tokens['refresh']},
            format='json',
        )
        assert refresh_response.status_code == status.HTTP_200_OK
        assert 'access' in refresh_response.data

        # Logout (cookie is sent automatically by test client; body still supported)
        logout_response = api_client.post(
            reverse('authentication:logout'),
            {},
            format='json',
        )
        assert logout_response.status_code == status.HTTP_200_OK

    def test_refresh_with_cookie_only(self, api_client):
        """Refresh works when sending only the httpOnly cookie (no body)."""
        UserFactory(email='cookie@example.com')
        login_response = api_client.post(
            reverse('authentication:login'),
            {'email': 'cookie@example.com', 'password': 'TestPass123!'},
            format='json',
        )
        assert login_response.status_code == status.HTTP_200_OK
        assert REFRESH_COOKIE_NAME in login_response.cookies

        refresh_response = api_client.post(
            reverse('authentication:token-refresh'),
            {},
            format='json',
        )
        assert refresh_response.status_code == status.HTTP_200_OK
        assert 'access' in refresh_response.data


@pytest.mark.django_db
@pytest.mark.integration
class TestLockoutFlow:
    def test_lockout_after_failed_attempts(self, api_client):
        UserFactory(email='victim@example.com')

        for _ in range(5):
            api_client.post(
                reverse('authentication:login'),
                {'email': 'victim@example.com', 'password': 'Wrong!'},
                format='json',
            )

        # Should be locked now
        response = api_client.post(
            reverse('authentication:login'),
            {'email': 'victim@example.com', 'password': 'TestPass123!'},
            format='json',
        )
        assert response.status_code == status.HTTP_423_LOCKED


@pytest.mark.django_db
@pytest.mark.integration
class TestPasswordResetFlow:
    def test_forgot_password_always_200(self, api_client):
        response = api_client.post(
            reverse('authentication:forgot-password'),
            {'email': 'nonexistent@example.com'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK

    def test_password_reset_flow(self, api_client):
        UserFactory(email='reset@example.com')

        # Request reset
        api_client.post(
            reverse('authentication:forgot-password'),
            {'email': 'reset@example.com'},
            format='json',
        )

        token = PasswordResetToken.objects.get(user__email='reset@example.com').token

        # Reset password
        response = api_client.post(
            reverse('authentication:reset-password'),
            {'token': token, 'new_password': 'NewSecure123!'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK

        # Login with new password
        login_response = api_client.post(
            reverse('authentication:login'),
            {'email': 'reset@example.com', 'password': 'NewSecure123!'},
            format='json',
        )
        assert login_response.status_code == status.HTTP_200_OK


@pytest.mark.django_db
@pytest.mark.integration
class TestChangePassword:
    def test_change_password(self, authenticated_client, user):
        response = authenticated_client.put(
            reverse('authentication:change-password'),
            {'old_password': 'TestPass123!', 'new_password': 'NewPass456!'},
            format='json',
        )
        assert response.status_code == status.HTTP_200_OK
        user.refresh_from_db()
        assert user.check_password('NewPass456!')

    def test_change_password_wrong_old(self, authenticated_client):
        response = authenticated_client.put(
            reverse('authentication:change-password'),
            {'old_password': 'WrongOld!', 'new_password': 'NewPass456!'},
            format='json',
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
@pytest.mark.integration
class TestSessionManagement:
    def test_list_sessions(self, authenticated_client, user):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(user)
        AuthService.create_session(user, refresh, ip='1.2.3.4')

        response = authenticated_client.get(reverse('authentication:session-list'))
        assert response.status_code == status.HTTP_200_OK

    def test_revoke_session(self, authenticated_client, user):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(user)
        session = AuthService.create_session(user, refresh, ip='1.2.3.4')

        response = authenticated_client.delete(
            reverse('authentication:session-revoke', kwargs={'session_id': session.id})
        )
        assert response.status_code == status.HTTP_200_OK
