"""Authentication schemas."""

from datetime import datetime

from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    """소셜 로그인 요청."""

    provider: str  # "google" | "github"


class LoginResponse(BaseModel):
    """소셜 로그인 URL 응답."""

    url: str


class TokenResponse(BaseModel):
    """토큰 응답."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class RefreshTokenRequest(BaseModel):
    """토큰 갱신 요청."""

    refresh_token: str


class UserResponse(BaseModel):
    """사용자 정보 응답."""

    id: str
    email: EmailStr
    display_name: str | None = None
    avatar_url: str | None = None
    provider: str
    created_at: datetime
    updated_at: datetime


class UpdateProfileRequest(BaseModel):
    """프로필 수정 요청."""

    display_name: str | None = None
    avatar_url: str | None = None


class LogoutResponse(BaseModel):
    """로그아웃 응답."""

    success: bool


class AuthCallbackRequest(BaseModel):
    """OAuth 콜백 요청."""

    code: str
    state: str | None = None
