"""Pytest configuration and fixtures."""

from datetime import datetime
from typing import Generator
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.main import app


# 테스트용 Mock 사용자 데이터
MOCK_USER = {
    "id": "test-user-123",
    "email": "test@example.com",
    "provider": "google",
    "display_name": "테스트 유저",
    "avatar_url": None,
    "created_at": datetime.now().isoformat(),
    "updated_at": datetime.now().isoformat(),
}

MOCK_USER_PROFILE = {
    "id": "test-user-123",
    "email": "test@example.com",
    "display_name": "테스트 유저",
    "avatar_url": None,
    "provider": "google",
    "created_at": datetime.now().isoformat(),
    "updated_at": datetime.now().isoformat(),
}


@pytest.fixture
def client() -> TestClient:
    """Create test client."""
    return TestClient(app)


@pytest.fixture
def mock_auth_service() -> Generator[None, None, None]:
    """Mock auth service for testing."""
    with patch("app.services.auth.auth_service.get_user_from_token") as mock_get_user, \
         patch("app.services.auth.auth_service.get_user_profile") as mock_get_profile:
        # 유효한 토큰에 대해 사용자 정보 반환
        def get_user_from_token(token: str):
            if token == "test_token" or token.startswith("valid_"):
                return MOCK_USER
            return None

        def get_user_profile(user_id: str):
            if user_id == "test-user-123":
                return MOCK_USER_PROFILE
            return None

        mock_get_user.side_effect = get_user_from_token
        mock_get_profile.side_effect = get_user_profile
        yield


@pytest.fixture
def auth_headers() -> dict[str, str]:
    """Create mock auth headers for testing."""
    return {"Authorization": "Bearer test_token"}


@pytest.fixture
def authenticated_client(client: TestClient, mock_auth_service: None) -> TestClient:
    """Create authenticated test client with mocked auth."""
    return client
