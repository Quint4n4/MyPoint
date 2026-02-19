from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from apps.tenants.models import Tenant

from .models import FailedLoginAttempt, PasswordResetToken, UserSession
from .utils import generate_token

User = get_user_model()

MAX_FAILED_ATTEMPTS = 5
LOCKOUT_DURATION = timedelta(minutes=30)
RATE_LIMIT_WINDOW = timedelta(minutes=15)
RATE_LIMIT_MAX_ATTEMPTS = 10
PASSWORD_RESET_EXPIRY = timedelta(hours=1)


class AuthService:
    @staticmethod
    @transaction.atomic
    def register_tenant_and_user(data):
        tenant_name = data['tenant_name']
        base_slug = slugify(tenant_name)
        slug = base_slug
        counter = 1
        while Tenant.all_objects.filter(slug=slug).exists():
            slug = f'{base_slug}-{counter}'
            counter += 1

        tenant = Tenant.objects.create(
            name=tenant_name,
            slug=slug,
            email=data['email'],
        )

        user = User.objects.create_user(
            email=data['email'],
            tenant=tenant,
            password=data['password'],
            first_name=data['first_name'],
            last_name=data['last_name'],
        )

        return tenant, user

    @staticmethod
    def authenticate_user(email, password, ip=None, user_agent=''):
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # Run hasher to prevent timing attacks
            User().set_password(password)
            FailedLoginAttempt.objects.create(
                email=email,
                ip_address=ip,
                user_agent=user_agent,
                failure_reason='user_not_found',
            )
            return None, 'invalid_credentials'

        if user.is_locked:
            FailedLoginAttempt.objects.create(
                email=email,
                ip_address=ip,
                user_agent=user_agent,
                failure_reason='account_locked',
            )
            return None, 'account_locked'

        if not user.is_active:
            return None, 'account_inactive'

        if not user.check_password(password):
            user.failed_login_attempts += 1
            update_fields = ['failed_login_attempts']

            if user.failed_login_attempts >= MAX_FAILED_ATTEMPTS:
                user.locked_until = timezone.now() + LOCKOUT_DURATION
                update_fields.append('locked_until')

            user.save(update_fields=update_fields)

            FailedLoginAttempt.objects.create(
                email=email,
                ip_address=ip,
                user_agent=user_agent,
                failure_reason='invalid_password',
            )
            return None, 'invalid_credentials'

        # Successful login — reset counters
        user.failed_login_attempts = 0
        user.locked_until = None
        user.last_login_at = timezone.now()
        user.save(update_fields=['failed_login_attempts', 'locked_until', 'last_login_at'])

        return user, None

    @staticmethod
    def create_session(user, refresh_token, ip=None, user_agent=''):
        expires_at = timezone.now() + settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME']
        return UserSession.objects.create(
            user=user,
            refresh_token=str(refresh_token),
            ip_address=ip,
            user_agent=user_agent,
            expires_at=expires_at,
        )

    @staticmethod
    def revoke_session(session_id, user):
        try:
            session = UserSession.objects.get(id=session_id, user=user, revoked=False)
        except UserSession.DoesNotExist:
            return False
        session.revoked = True
        session.is_active = False
        session.revoked_at = timezone.now()
        session.save(update_fields=['revoked', 'is_active', 'revoked_at'])
        return True

    @staticmethod
    def revoke_all_sessions(user):
        UserSession.objects.filter(user=user, revoked=False).update(
            revoked=True,
            is_active=False,
            revoked_at=timezone.now(),
        )

    @staticmethod
    def request_password_reset(email):
        try:
            user = User.objects.get(email=email, is_active=True)
        except User.DoesNotExist:
            return None

        token = generate_token()
        PasswordResetToken.objects.create(
            user=user,
            token=token,
            expires_at=timezone.now() + PASSWORD_RESET_EXPIRY,
        )
        return token

    @staticmethod
    def reset_password(token, new_password):
        try:
            reset_token = PasswordResetToken.objects.get(token=token)
        except PasswordResetToken.DoesNotExist:
            return False, 'invalid_token'

        if not reset_token.is_valid:
            return False, 'token_expired'

        user = reset_token.user
        user.set_password(new_password)
        user.password_changed_at = timezone.now()
        user.failed_login_attempts = 0
        user.locked_until = None
        user.save(update_fields=['password', 'password_changed_at', 'failed_login_attempts', 'locked_until'])

        reset_token.used = True
        reset_token.used_at = timezone.now()
        reset_token.save(update_fields=['used', 'used_at'])

        return True, None

    @staticmethod
    def change_password(user, old_password, new_password):
        if not user.check_password(old_password):
            return False, 'invalid_old_password'

        user.set_password(new_password)
        user.password_changed_at = timezone.now()
        user.save(update_fields=['password', 'password_changed_at'])
        return True, None

    @staticmethod
    def verify_email(token):
        try:
            reset_token = PasswordResetToken.objects.get(token=token)
        except PasswordResetToken.DoesNotExist:
            return False

        if not reset_token.is_valid:
            return False

        user = reset_token.user
        user.email_verified = True
        user.save(update_fields=['email_verified'])

        reset_token.used = True
        reset_token.used_at = timezone.now()
        reset_token.save(update_fields=['used', 'used_at'])
        return True

    @staticmethod
    def unlock_account(token):
        try:
            reset_token = PasswordResetToken.objects.get(token=token)
        except PasswordResetToken.DoesNotExist:
            return False

        if not reset_token.is_valid:
            return False

        user = reset_token.user
        user.failed_login_attempts = 0
        user.locked_until = None
        user.save(update_fields=['failed_login_attempts', 'locked_until'])

        reset_token.used = True
        reset_token.used_at = timezone.now()
        reset_token.save(update_fields=['used', 'used_at'])
        return True

    @staticmethod
    def check_rate_limit(email, ip):
        window_start = timezone.now() - RATE_LIMIT_WINDOW
        count = FailedLoginAttempt.objects.filter(
            created_at__gte=window_start,
        ).filter(
            email=email,
        ).count()

        ip_count = FailedLoginAttempt.objects.filter(
            created_at__gte=window_start,
            ip_address=ip,
        ).count()

        return max(count, ip_count) < RATE_LIMIT_MAX_ATTEMPTS
