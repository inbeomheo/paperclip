"""Workflow schemas."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class Position(BaseModel):
    """노드 위치."""

    x: float
    y: float


class NodeData(BaseModel):
    """노드 데이터."""

    type: str  # "agent" | "mcp" | "tool" | "prompt"
    name: str
    description: str | None = None
    prompt: str | None = None
    tools: list[str] = Field(default_factory=list)
    model: str | None = None
    serverUrl: str | None = None
    toolType: str | None = None
    content: str | None = None
    variables: list[str] = Field(default_factory=list)


class WorkflowNode(BaseModel):
    """워크플로우 노드."""

    id: str
    type: str
    position: Position
    data: NodeData


class WorkflowEdge(BaseModel):
    """워크플로우 엣지."""

    id: str
    source: str
    target: str
    type: str | None = None
    label: str | None = None


class WorkflowCreate(BaseModel):
    """워크플로우 생성 요청."""

    name: str | None = None
    description: str | None = None
    nodes: list[WorkflowNode] = Field(default_factory=list)
    edges: list[WorkflowEdge] = Field(default_factory=list)


class WorkflowUpdate(BaseModel):
    """워크플로우 수정 요청."""

    name: str | None = None
    description: str | None = None
    nodes: list[WorkflowNode] | None = None
    edges: list[WorkflowEdge] | None = None
    is_public: bool | None = None


class WorkflowResponse(BaseModel):
    """워크플로우 응답."""

    id: str
    user_id: str
    name: str
    description: str | None
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]
    is_public: bool
    created_at: datetime
    updated_at: datetime


class WorkflowSummary(BaseModel):
    """워크플로우 요약 (목록용)."""

    id: str
    name: str
    description: str | None
    node_count: int
    is_public: bool
    created_at: datetime
    updated_at: datetime


class PaginatedWorkflows(BaseModel):
    """페이지네이션된 워크플로우 목록."""

    items: list[WorkflowSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class DeleteResponse(BaseModel):
    """삭제 응답."""

    success: bool


class ExportRequest(BaseModel):
    """Export 요청."""

    format: str = "markdown"  # "markdown" | "json"


class ExportFile(BaseModel):
    """Export 파일."""

    path: str
    content: str


class ExportResponse(BaseModel):
    """Export 응답."""

    filename: str
    files: list[ExportFile]


class ValidateResponse(BaseModel):
    """유효성 검사 응답."""

    valid: bool
    errors: list[str]
    warnings: list[str]
