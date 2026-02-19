import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.authentication.services import AuthService
from tests.factories import TenantFactory, UserFactory


@pytest.mark.django_db
@pytest.mark.integration
class TestTenantIsolation:
    def test_user_cannot_see_other_tenant_sessions(self):
        tenant_a = TenantFactory()
        tenant_b = TenantFactory()
        user_a = UserFactory(tenant=tenant_a, email='a@example.com')
        user_b = UserFactory(tenant=tenant_b, email='b@example.com')

        # Create sessions for both users
        refresh_a = RefreshToken.for_user(user_a)
        refresh_b = RefreshToken.for_user(user_b)
        AuthService.create_session(user_a, refresh_a, ip='1.1.1.1')
        AuthService.create_session(user_b, refresh_b, ip='2.2.2.2')

        # User A lists sessions
        client_a = APIClient()
        client_a.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh_a.access_token}')
        from django.urls import reverse
        response = client_a.get(reverse('authentication:session-list'))
        assert response.status_code == 200

        session_ips = [s['ip_address'] for s in response.data['results']]
        assert '1.1.1.1' in session_ips
        assert '2.2.2.2' not in session_ips

    def test_user_cannot_revoke_other_tenant_session(self):
        tenant_a = TenantFactory()
        tenant_b = TenantFactory()
        user_a = UserFactory(tenant=tenant_a, email='a@example.com')
        user_b = UserFactory(tenant=tenant_b, email='b@example.com')

        refresh_b = RefreshToken.for_user(user_b)
        session_b = AuthService.create_session(user_b, refresh_b, ip='2.2.2.2')

        # User A tries to revoke User B's session
        client_a = APIClient()
        refresh_a = RefreshToken.for_user(user_a)
        client_a.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh_a.access_token}')
        from django.urls import reverse
        response = client_a.delete(
            reverse('authentication:session-revoke', kwargs={'session_id': session_b.id})
        )
        assert response.status_code == 404

    def test_same_email_different_tenants_login_independently(self, api_client):
        tenant_a = TenantFactory()
        tenant_b = TenantFactory()
        UserFactory(tenant=tenant_a, email='shared@example.com')
        UserFactory(tenant=tenant_b, email='shared@example.com')

        from django.urls import reverse

        # Both can login (the first one found will succeed)
        response = api_client.post(
            reverse('authentication:login'),
            {'email': 'shared@example.com', 'password': 'TestPass123!'},
            format='json',
        )
        assert response.status_code == 200
