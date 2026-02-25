"""Authentication service using Supabase Auth."""

from typing import Any

from supabase_auth.errors import AuthApiError
from supabase import Client

from app.core.config import settings


class AuthService:
    """Authentication service for Supabase Auth."""

    _client: Client | None = None
    _admin_client: Client | None = None

    @property
    def client(self) -> Client:
        """Lazy load Supabase client."""
        if self._client is None:
            from app.core.supabase import get_supabase_client
            self._client = get_supabase_client()
        return self._client

    @property
    def admin_client(self) -> Client:
        """Lazy load Supabase admin client."""
        if self._admin_client is None:
            from app.core.supabase import get_supabase_admin_client
            self._admin_client = get_supabase_admin_client()
        return self._admin_client

    def get_oauth_url(self, provider: str, redirect_url: str | None = None) -> str:
        """
        Get OAuth URL for social login.

        Args:
            provider: OAuth provider ("google" or "github")
            redirect_url: Optional redirect URL after login

        Returns:
            OAuth URL for redirect
        """
        # Supabase Auth의 OAuth URL 생성
        options = {}
        if redirect_url:
            options["redirect_to"] = redirect_url

        response = self.client.auth.sign_in_with_oauth(
            {
                "provider": provider,
                "options": options,
            }
        )
        return response.url

    def get_user_from_token(self, access_token: str) -> dict[str, Any] | None:
        """
        Validate access token and get user info.

        Args:
            access_token: JWT access token

        Returns:
            User data if valid, None otherwise
        """
        try:
            # Supabase에서 토큰으로 사용자 정보 가져오기
            response = self.client.auth.get_user(access_token)
            if response and response.user:
                return {
                    "id": response.user.id,
                    "email": response.user.email,
                    "provider": response.user.app_metadata.get("provider", "unknown"),
                    "user_metadata": response.user.user_metadata,
                }
            return None
        except AuthApiError:
            return None

    def get_user_profile(self, user_id: str) -> dict[str, Any] | None:
        """
        Get user profile from cf_users table.

        Args:
            user_id: User UUID

        Returns:
            User profile data
        """
        response = self.admin_client.table("cf_users").select("*").eq("id", user_id).single().execute()
        return response.data if response.data else None

    def update_user_profile(
        self, user_id: str, display_name: str | None = None, avatar_url: str | None = None
    ) -> dict[str, Any] | None:
        """
        Update user profile.

        Args:
            user_id: User UUID
            display_name: Optional new display name
            avatar_url: Optional new avatar URL

        Returns:
            Updated user profile data
        """
        update_data = {}
        if display_name is not None:
            update_data["display_name"] = display_name
        if avatar_url is not None:
            update_data["avatar_url"] = avatar_url

        if not update_data:
            return self.get_user_profile(user_id)

        response = (
            self.admin_client.table("cf_users")
            .update(update_data)
            .eq("id", user_id)
            .execute()
        )
        return response.data[0] if response.data else None

    def refresh_token(self, refresh_token: str) -> dict[str, Any] | None:
        """
        Refresh access token using refresh token.

        Args:
            refresh_token: Refresh token

        Returns:
            New token data if valid
        """
        try:
            response = self.client.auth.refresh_session(refresh_token)
            if response and response.session:
                return {
                    "access_token": response.session.access_token,
                    "refresh_token": response.session.refresh_token,
                    "expires_in": response.session.expires_in,
                }
            return None
        except AuthApiError:
            return None

    def sign_out(self) -> bool:
        """
        Sign out current Supabase session.

        Note:
            This SDK call is session-based and does not revoke arbitrary bearer
            tokens received by the API.

        Returns:
            True if successful
        """
        try:
            # Supabase Auth에서 로그아웃
            self.client.auth.sign_out()
            return True
        except AuthApiError:
            return False


# Singleton instance
auth_service = AuthService()
