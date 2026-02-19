import pytest

from apps.authentication.serializers import (
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    LoginSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
)


class TestRegisterSerializer:
    def test_valid_data(self):
        data = {
            'tenant_name': 'My Store',
            'email': 'owner@store.com',
            'password': 'SecurePass123!',
            'first_name': 'John',
            'last_name': 'Doe',
        }
        serializer = RegisterSerializer(data=data)
        assert serializer.is_valid(), serializer.errors

    def test_missing_email(self):
        data = {
            'tenant_name': 'My Store',
            'password': 'SecurePass123!',
            'first_name': 'John',
            'last_name': 'Doe',
        }
        serializer = RegisterSerializer(data=data)
        assert not serializer.is_valid()
        assert 'email' in serializer.errors

    def test_short_password(self):
        data = {
            'tenant_name': 'My Store',
            'email': 'owner@store.com',
            'password': 'short',
            'first_name': 'John',
            'last_name': 'Doe',
        }
        serializer = RegisterSerializer(data=data)
        assert not serializer.is_valid()
        assert 'password' in serializer.errors

    def test_invalid_email(self):
        data = {
            'tenant_name': 'My Store',
            'email': 'not-an-email',
            'password': 'SecurePass123!',
            'first_name': 'John',
            'last_name': 'Doe',
        }
        serializer = RegisterSerializer(data=data)
        assert not serializer.is_valid()
        assert 'email' in serializer.errors


class TestLoginSerializer:
    def test_valid_data(self):
        data = {'email': 'user@example.com', 'password': 'password123'}
        serializer = LoginSerializer(data=data)
        assert serializer.is_valid()

    def test_missing_password(self):
        data = {'email': 'user@example.com'}
        serializer = LoginSerializer(data=data)
        assert not serializer.is_valid()
        assert 'password' in serializer.errors


class TestChangePasswordSerializer:
    def test_valid_data(self):
        data = {'old_password': 'OldPass123!', 'new_password': 'NewPass456!'}
        serializer = ChangePasswordSerializer(data=data)
        assert serializer.is_valid(), serializer.errors

    def test_short_new_password(self):
        data = {'old_password': 'OldPass123!', 'new_password': 'short'}
        serializer = ChangePasswordSerializer(data=data)
        assert not serializer.is_valid()


class TestForgotPasswordSerializer:
    def test_valid_email(self):
        serializer = ForgotPasswordSerializer(data={'email': 'user@example.com'})
        assert serializer.is_valid()

    def test_invalid_email(self):
        serializer = ForgotPasswordSerializer(data={'email': 'invalid'})
        assert not serializer.is_valid()


class TestResetPasswordSerializer:
    def test_valid_data(self):
        data = {'token': 'some-token', 'new_password': 'NewSecure123!'}
        serializer = ResetPasswordSerializer(data=data)
        assert serializer.is_valid(), serializer.errors

    def test_missing_token(self):
        data = {'new_password': 'NewSecure123!'}
        serializer = ResetPasswordSerializer(data=data)
        assert not serializer.is_valid()
        assert 'token' in serializer.errors
