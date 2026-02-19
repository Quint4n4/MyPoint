from datetime import timedelta

import pytest
from django.utils import timezone

from apps.authentication.models import FailedLoginAttempt, PasswordResetToken, UserSession
from apps.authentication.services import AuthService
from tests.factories import TenantFactory, UserFactory


@pytest.mark.django_db
class TestAuthServiceRegister:
    def test_register_tenant_and_user(self):
        data = {
            'tenant_name': 'My Store',
            'email': 'owner@store.com',
            'password': 'SecurePass123!',
            'first_name': 'John',
            'last_name': 'Doe',
        }
        tenant, user = AuthService.register_tenant_and_user(data)

        assert tenant.name == 'My Store'
        assert tenant.slug == 'my-store'
        assert user.email == 'owner@store.com'
        assert user.tenant == tenant
        assert user.check_password('SecurePass123!')

    def test_register_duplicate_slug_gets_suffix(self):
        TenantFactory(slug='my-store')
        data = {
            'tenant_name': 'My Store',
            'email': 'owner2@store.com',
            'password': 'SecurePass123!',
            'first_name': 'Jane',
            'last_name': 'Doe',
        }
        tenant, user = AuthService.register_tenant_and_user(data)
        assert tenant.slug == 'my-store-1'


@pytest.mark.django_db
class TestAuthServiceLogin:
    def test_successful_login(self):
        user = UserFactory(email='test@example.com')
        result_user, error = AuthService.authenticate_user(
            'test@example.com', 'TestPass123!'
        )
        assert result_user == user
        assert error is None
        user.refresh_from_db()
        assert user.failed_login_attempts == 0

    def test_wrong_password(self):
        UserFactory(email='test@example.com')
        result_user, error = AuthService.authenticate_user(
            'test@example.com', 'WrongPass!'
        )
        assert result_user is None
        assert error == 'invalid_credentials'

    def test_nonexistent_user(self):
        result_user, error = AuthService.authenticate_user(
            'nobody@example.com', 'SomePass!'
        )
        assert result_user is None
        assert error == 'invalid_credentials'
        assert FailedLoginAttempt.objects.filter(email='nobody@example.com').exists()

    def test_locked_account_rejects_login(self):
        UserFactory(
            email='locked@example.com',
            locked_until=timezone.now() + timedelta(minutes=30),
            failed_login_attempts=5,
        )
        result_user, error = AuthService.authenticate_user(
            'locked@example.com', 'TestPass123!'
        )
        assert result_user is None
        assert error == 'account_locked'

    def test_inactive_account(self):
        UserFactory(email='inactive@example.com', is_active=False)
        result_user, error = AuthService.authenticate_user(
            'inactive@example.com', 'TestPass123!'
        )
        assert result_user is None
        assert error == 'account_inactive'

    def test_lockout_after_max_attempts(self):
        user = UserFactory(email='victim@example.com', failed_login_attempts=4)
        AuthService.authenticate_user('victim@example.com', 'WrongPass!')
        user.refresh_from_db()
        assert user.failed_login_attempts == 5
        assert user.locked_until is not None
        assert user.is_locked is True

    def test_successful_login_resets_counters(self):
        user = UserFactory(email='reset@example.com', failed_login_attempts=3)
        AuthService.authenticate_user('reset@example.com', 'TestPass123!')
        user.refresh_from_db()
        assert user.failed_login_attempts == 0
        assert user.locked_until is None

    def test_failed_login_creates_attempt_record(self):
        UserFactory(email='test@example.com')
        AuthService.authenticate_user(
            'test@example.com', 'WrongPass!', ip='1.2.3.4', user_agent='TestAgent'
        )
        attempt = FailedLoginAttempt.objects.get(email='test@example.com')
        assert attempt.ip_address == '1.2.3.4'
        assert attempt.user_agent == 'TestAgent'


@pytest.mark.django_db
class TestAuthServiceSessions:
    def test_create_session(self):
        user = UserFactory()
        session = AuthService.create_session(
            user, 'refresh-token-abc', ip='1.2.3.4', user_agent='TestBrowser'
        )
        assert session.user == user
        assert session.refresh_token == 'refresh-token-abc'
        assert session.ip_address == '1.2.3.4'
        assert session.is_active is True

    def test_revoke_session(self):
        user = UserFactory()
        session = AuthService.create_session(user, 'token-1', ip='1.2.3.4')
        result = AuthService.revoke_session(session.id, user)
        assert result is True
        session.refresh_from_db()
        assert session.revoked is True
        assert session.is_active is False

    def test_revoke_nonexistent_session(self):
        user = UserFactory()
        import uuid
        result = AuthService.revoke_session(uuid.uuid4(), user)
        assert result is False

    def test_revoke_all_sessions(self):
        user = UserFactory()
        AuthService.create_session(user, 'token-1', ip='1.2.3.4')
        AuthService.create_session(user, 'token-2', ip='1.2.3.4')
        AuthService.revoke_all_sessions(user)
        assert UserSession.objects.filter(user=user, revoked=False).count() == 0


@pytest.mark.django_db
class TestAuthServicePasswordReset:
    def test_request_password_reset(self):
        UserFactory(email='test@example.com')
        token = AuthService.request_password_reset('test@example.com')
        assert token is not None
        assert PasswordResetToken.objects.filter(user__email='test@example.com').exists()

    def test_request_reset_nonexistent_email(self):
        token = AuthService.request_password_reset('nobody@example.com')
        assert token is None

    def test_reset_password(self):
        user = UserFactory(email='test@example.com')
        token = AuthService.request_password_reset('test@example.com')
        success, error = AuthService.reset_password(token, 'NewSecurePass123!')
        assert success is True
        user.refresh_from_db()
        assert user.check_password('NewSecurePass123!')
        assert user.failed_login_attempts == 0

    def test_reset_password_invalid_token(self):
        success, error = AuthService.reset_password('invalid-token', 'NewPass!')
        assert success is False
        assert error == 'invalid_token'

    def test_reset_password_expired_token(self):
        user = UserFactory(email='test@example.com')
        token_obj = PasswordResetToken.objects.create(
            user=user,
            token='expired-token',
            expires_at=timezone.now() - timedelta(hours=1),
        )
        success, error = AuthService.reset_password('expired-token', 'NewPass!')
        assert success is False
        assert error == 'token_expired'

    def test_change_password(self):
        user = UserFactory(email='test@example.com')
        success, error = AuthService.change_password(user, 'TestPass123!', 'NewPass456!')
        assert success is True
        user.refresh_from_db()
        assert user.check_password('NewPass456!')

    def test_change_password_wrong_old(self):
        user = UserFactory(email='test@example.com')
        success, error = AuthService.change_password(user, 'WrongOld!', 'NewPass456!')
        assert success is False
        assert error == 'invalid_old_password'
