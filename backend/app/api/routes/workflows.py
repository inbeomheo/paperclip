"""Workflow API routes."""

import math

from fastapi import APIRouter, HTTPException, Query, status

from app.api.deps import CurrentUser
from app.schemas.workflow import (
    DeleteResponse,
    ExportRequest,
    ExportResponse,
    PaginatedWorkflows,
    ValidateResponse,
    WorkflowCreate,
    WorkflowResponse,
    WorkflowSummary,
    WorkflowUpdate,
)
from app.services.workflow import workflow_service

router = APIRouter(prefix="/workflows", tags=["workflows"])


@router.get("", response_model=PaginatedWorkflows)
async def list_workflows(
    current_user: CurrentUser,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> PaginatedWorkflows:
    """
    사용자의 워크플로우 목록 조회.

    페이지네이션을 지원합니다.
    """
    items, total = workflow_service.list_workflows(
        user_id=current_user["id"],
        page=page,
        page_size=page_size,
    )

    return PaginatedWorkflows(
        items=[WorkflowSummary(**item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=math.ceil(total / page_size) if total > 0 else 0,
    )


@router.post("", response_model=WorkflowResponse, status_code=status.HTTP_201_CREATED)
async def create_workflow(
    current_user: CurrentUser,
    data: WorkflowCreate = WorkflowCreate(),
) -> WorkflowResponse:
    """
    새 워크플로우 생성.

    이름을 지정하지 않으면 "새 워크플로우"로 생성됩니다.
    """
    workflow = workflow_service.create_workflow(
        user_id=current_user["id"],
        data=data,
    )
    return WorkflowResponse(**workflow)


@router.get("/{workflow_id}", response_model=WorkflowResponse)
async def get_workflow(
    workflow_id: str,
    current_user: CurrentUser,
) -> WorkflowResponse:
    """
    워크플로우 상세 조회.

    본인의 워크플로우만 조회할 수 있습니다.
    """
    workflow = workflow_service.get_workflow(
        workflow_id=workflow_id,
        user_id=current_user["id"],
    )

    if not workflow:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workflow not found",
        )

    return WorkflowResponse(**workflow)


@router.patch("/{workflow_id}", response_model=WorkflowResponse)
async def update_workflow(
    workflow_id: str,
    data: WorkflowUpdate,
    current_user: CurrentUser,
) -> WorkflowResponse:
    """
    워크플로우 수정.

    이름, 설명, 노드, 엣지를 수정할 수 있습니다.
    """
    workflow = workflow_service.update_workflow(
        workflow_id=workflow_id,
        user_id=current_user["id"],
        data=data,
    )

    if not workflow:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workflow not found",
        )

    return WorkflowResponse(**workflow)


@router.delete("/{workflow_id}", response_model=DeleteResponse)
async def delete_workflow(
    workflow_id: str,
    current_user: CurrentUser,
) -> DeleteResponse:
    """
    워크플로우 삭제.
    """
    success = workflow_service.delete_workflow(
        workflow_id=workflow_id,
        user_id=current_user["id"],
    )

    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workflow not found",
        )

    return DeleteResponse(success=True)


@router.post("/{workflow_id}/export", response_model=ExportResponse)
async def export_workflow(
    workflow_id: str,
    data: ExportRequest,
    current_user: CurrentUser,
) -> ExportResponse:
    """
    워크플로우 내보내기.

    에이전트 노드를 마크다운 파일로 변환합니다.
    """
    result = workflow_service.export_workflow(
        workflow_id=workflow_id,
        user_id=current_user["id"],
        format=data.format,
    )

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workflow not found",
        )

    return ExportResponse(**result)


@router.post("/{workflow_id}/validate", response_model=ValidateResponse)
async def validate_workflow(
    workflow_id: str,
    current_user: CurrentUser,
) -> ValidateResponse:
    """
    워크플로우 유효성 검사.

    노드와 엣지의 유효성을 검사합니다.
    """
    result = workflow_service.validate_workflow(
        workflow_id=workflow_id,
        user_id=current_user["id"],
    )

    return ValidateResponse(**result)
