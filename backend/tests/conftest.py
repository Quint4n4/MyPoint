"""
pytest configuration and shared fixtures for myPoint backend.
"""
from pathlib import Path

from dotenv import load_dotenv

# Load .env before Django reads DATABASES settings
load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / '.env')

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from tests.factories import (
    BranchFactory,
    RoleFactory,
    TenantFactory,
    UserFactory,
    UserRoleFactory,
)


@pytest.fixture
def api_client():
    """Return DRF APIClient."""
    return APIClient()


@pytest.fixture
def tenant(db):
    """Create and return a test tenant."""
    return TenantFactory()


@pytest.fixture
def user(db, tenant):
    """Create and return a test user."""
    return UserFactory(tenant=tenant)


@pytest.fixture
def authenticated_client(api_client, user):
    """Return an authenticated APIClient."""
    refresh = RefreshToken.for_user(user)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')
    return api_client


@pytest.fixture
def branch(db, tenant):
    """Create and return a test branch."""
    return BranchFactory(tenant=tenant, is_main=True)


@pytest.fixture
def owner_role(db):
    """Create and return an owner role."""
    return RoleFactory(name='owner', display_name='Dueño', hierarchy_level=3)


@pytest.fixture
def cashier_role(db):
    """Create and return a cashier role."""
    return RoleFactory(name='cashier', display_name='Cajero', hierarchy_level=7)


@pytest.fixture
def user_with_role(user, owner_role):
    """Create a user with the owner role assigned."""
    UserRoleFactory(user=user, role=owner_role, all_branches=True)
    return user
