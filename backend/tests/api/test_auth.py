"""
인증 API 테스트 (RED 상태 - 구현 전 테스트)

T0.5.2: 테스트 스켈레톤 작성
Phase 1에서 구현 예정
"""

import pytest
from fastapi.testclient import TestClient


class TestAuthLogin:
    """POST /api/auth/login - 소셜 로그인 URL 생성"""

    def test_google_login_returns_oauth_url(self, client: TestClient) -> None:
        """Google 로그인 요청 시 OAuth URL을 반환해야 함"""
        response = client.post(
            "/api/auth/login",
            json={"provider": "google"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "url" in data
        assert "accounts.google.com" in data["url"]

    def test_github_login_returns_oauth_url(self, client: TestClient) -> None:
        """GitHub 로그인 요청 시 OAuth URL을 반환해야 함"""
        response = client.post(
            "/api/auth/login",
            json={"provider": "github"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "url" in data
        assert "github.com" in data["url"]

    def test_invalid_provider_returns_error(self, client: TestClient) -> None:
        """잘못된 provider 요청 시 400 에러 반환"""
        response = client.post(
            "/api/auth/login",
            json={"provider": "invalid"}
        )
        assert response.status_code == 400


class TestAuthMe:
    """GET /api/auth/me - 현재 사용자 정보 조회"""

    def test_get_me_without_token_returns_401(self, client: TestClient) -> None:
        """토큰 없이 요청 시 401 반환"""
        response = client.get("/api/auth/me")
        assert response.status_code == 401

    def test_get_me_with_valid_token_returns_user(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """유효한 토큰으로 요청 시 사용자 정보 반환"""
        response = client.get("/api/auth/me", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "email" in data
        assert "display_name" in data

    def test_get_me_with_invalid_token_returns_401(
        self, client: TestClient
    ) -> None:
        """잘못된 토큰으로 요청 시 401 반환"""
        response = client.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer invalid_token"}
        )
        assert response.status_code == 401


class TestAuthUpdateProfile:
    """PATCH /api/auth/me - 프로필 수정"""

    def test_update_display_name(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """display_name 수정 성공"""
        response = client.patch(
            "/api/auth/me",
            headers=auth_headers,
            json={"display_name": "새 이름"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["display_name"] == "새 이름"

    def test_update_without_token_returns_401(
        self, client: TestClient
    ) -> None:
        """토큰 없이 수정 시 401 반환"""
        response = client.patch(
            "/api/auth/me",
            json={"display_name": "새 이름"}
        )
        assert response.status_code == 401


class TestAuthLogout:
    """POST /api/auth/logout - 로그아웃"""

    def test_logout_success(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """로그아웃 성공"""
        response = client.post("/api/auth/logout", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True

    def test_logout_without_token_returns_401(
        self, client: TestClient
    ) -> None:
        """토큰 없이 로그아웃 시 401 반환"""
        response = client.post("/api/auth/logout")
        assert response.status_code == 401
