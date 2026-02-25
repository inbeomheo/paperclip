"""Authentication API routes."""

from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentUser
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    RefreshTokenRequest,
    TokenResponse,
    UpdateProfileRequest,
    UserResponse,
)
from app.services.auth import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest) -> LoginResponse:
    """
    소셜 로그인 URL 생성.

    Google 또는 GitHub OAuth URL을 반환합니다.
    프론트엔드에서 이 URL로 리다이렉트하여 로그인을 진행합니다.
    """
    valid_providers = ["google", "github"]

    if request.provider not in valid_providers:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid provider. Must be one of: {valid_providers}",
        )

    try:
        oauth_url = auth_service.get_oauth_url(request.provider)
        return LoginResponse(url=oauth_url)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate OAuth URL: {str(e)}",
        )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: CurrentUser) -> UserResponse:
    """
    현재 로그인된 사용자 정보 조회.

    유효한 액세스 토큰이 필요합니다.
    """
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        display_name=current_user.get("display_name"),
        avatar_url=current_user.get("avatar_url"),
        provider=current_user.get("provider", "unknown"),
        created_at=current_user.get("created_at"),
        updated_at=current_user.get("updated_at"),
    )


@router.patch("/me", response_model=UserResponse)
async def update_profile(
    request: UpdateProfileRequest, current_user: CurrentUser
) -> UserResponse:
    """
    사용자 프로필 수정.

    display_name과 avatar_url을 수정할 수 있습니다.
    """
    updated = auth_service.update_user_profile(
        user_id=current_user["id"],
        display_name=request.display_name,
        avatar_url=request.avatar_url,
    )

    if not updated:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update profile",
        )

    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        display_name=updated.get("display_name"),
        avatar_url=updated.get("avatar_url"),
        provider=current_user.get("provider", "unknown"),
        created_at=updated.get("created_at"),
        updated_at=updated.get("updated_at"),
    )


@router.post("/logout", response_model=LogoutResponse)
async def logout(current_user: CurrentUser) -> LogoutResponse:
    """
    로그아웃.

    현재 세션을 종료합니다.
    """
    # 로그아웃은 주로 클라이언트에서 토큰을 삭제하는 방식으로 처리됨
    # 서버에서는 추가적인 처리가 필요한 경우에만 구현
    # Policy: token/session invalidation is handled on the client (token clear).
    # The API endpoint validates auth and returns an acknowledgement.
    return LogoutResponse(success=True)


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(request: RefreshTokenRequest) -> TokenResponse:
    """
    액세스 토큰 갱신.

    리프레시 토큰을 사용하여 새로운 액세스 토큰을 발급받습니다.
    """
    result = auth_service.refresh_token(request.refresh_token)

    if not result:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )

    return TokenResponse(
        access_token=result["access_token"],
        refresh_token=result["refresh_token"],
        expires_in=result.get("expires_in", 3600),
    )
