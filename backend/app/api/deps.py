"""API Dependencies."""

from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.services.auth import auth_service

# HTTP Bearer 토큰 스키마
security = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)]
) -> dict:
    """
    현재 인증된 사용자 정보를 가져옵니다.

    Args:
        credentials: HTTP Bearer 토큰

    Returns:
        사용자 정보 딕셔너리

    Raises:
        HTTPException: 인증 실패 시 401 에러
    """
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 토큰에서 사용자 정보 추출
    user_data = auth_service.get_user_from_token(credentials.credentials)

    if not user_data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # cf_users 테이블에서 프로필 정보 가져오기
    profile = auth_service.get_user_profile(user_data["id"])

    if profile:
        user_data.update({
            "display_name": profile.get("display_name"),
            "avatar_url": profile.get("avatar_url"),
            "created_at": profile.get("created_at"),
            "updated_at": profile.get("updated_at"),
        })

    return user_data


async def get_current_user_optional(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)]
) -> dict | None:
    """
    현재 사용자 정보를 가져오되, 인증이 필수가 아닌 경우.

    Args:
        credentials: HTTP Bearer 토큰 (선택)

    Returns:
        사용자 정보 또는 None
    """
    if not credentials:
        return None

    user_data = auth_service.get_user_from_token(credentials.credentials)
    if not user_data:
        return None

    profile = auth_service.get_user_profile(user_data["id"])
    if profile:
        user_data.update({
            "display_name": profile.get("display_name"),
            "avatar_url": profile.get("avatar_url"),
            "created_at": profile.get("created_at"),
            "updated_at": profile.get("updated_at"),
        })

    return user_data


# Type aliases for dependency injection
CurrentUser = Annotated[dict, Depends(get_current_user)]
OptionalUser = Annotated[dict | None, Depends(get_current_user_optional)]
