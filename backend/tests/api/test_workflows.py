"""
워크플로우 API 테스트

T0.5.2: 테스트 스켈레톤 작성
Phase 2에서 구현
"""

from unittest.mock import patch, MagicMock
from datetime import datetime

import pytest
from fastapi.testclient import TestClient


# Mock 워크플로우 데이터
MOCK_WORKFLOW = {
    "id": "workflow-1",
    "user_id": "test-user-123",
    "name": "테스트 워크플로우",
    "description": "설명",
    "nodes": [],
    "edges": [],
    "is_public": False,
    "created_at": datetime.now().isoformat(),
    "updated_at": datetime.now().isoformat(),
}


class TestListWorkflows:
    """GET /api/workflows - 워크플로우 목록 조회"""

    def test_list_workflows_without_token_returns_401(
        self, client: TestClient
    ) -> None:
        """토큰 없이 요청 시 401 반환"""
        response = client.get("/api/workflows")
        assert response.status_code == 401

    def test_list_workflows_returns_paginated_response(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """워크플로우 목록은 페이지네이션된 응답 반환"""
        with patch("app.services.workflow.workflow_service.list_workflows") as mock:
            mock.return_value = ([], 0)
            response = client.get("/api/workflows", headers=auth_headers)
            assert response.status_code == 200
            data = response.json()
            assert "items" in data
            assert "total" in data
            assert "page" in data
            assert "page_size" in data
            assert "total_pages" in data

    def test_list_workflows_pagination(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """페이지네이션 파라미터 동작 확인"""
        with patch("app.services.workflow.workflow_service.list_workflows") as mock:
            mock.return_value = ([], 0)
            response = client.get(
                "/api/workflows?page=1&page_size=5",
                headers=auth_headers
            )
            assert response.status_code == 200
            data = response.json()
            assert data["page"] == 1
            assert data["page_size"] == 5


class TestCreateWorkflow:
    """POST /api/workflows - 워크플로우 생성"""

    def test_create_workflow_with_default_name(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """기본 이름으로 워크플로우 생성"""
        with patch("app.services.workflow.workflow_service.create_workflow") as mock:
            mock.return_value = {
                **MOCK_WORKFLOW,
                "name": "새 워크플로우",
            }
            response = client.post(
                "/api/workflows",
                headers=auth_headers,
                json={}
            )
            assert response.status_code == 201
            data = response.json()
            assert "id" in data
            assert data["name"] == "새 워크플로우"
            assert data["nodes"] == []
            assert data["edges"] == []

    def test_create_workflow_with_custom_name(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """사용자 지정 이름으로 워크플로우 생성"""
        with patch("app.services.workflow.workflow_service.create_workflow") as mock:
            mock.return_value = {
                **MOCK_WORKFLOW,
                "name": "테스트 워크플로우",
                "description": "설명",
            }
            response = client.post(
                "/api/workflows",
                headers=auth_headers,
                json={"name": "테스트 워크플로우", "description": "설명"}
            )
            assert response.status_code == 201
            data = response.json()
            assert data["name"] == "테스트 워크플로우"
            assert data["description"] == "설명"

    def test_create_workflow_without_token_returns_401(
        self, client: TestClient
    ) -> None:
        """토큰 없이 생성 시 401 반환"""
        response = client.post("/api/workflows", json={})
        assert response.status_code == 401


class TestGetWorkflow:
    """GET /api/workflows/:id - 워크플로우 상세 조회"""

    def test_get_own_workflow(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """내 워크플로우 조회 성공"""
        with patch("app.services.workflow.workflow_service.get_workflow") as mock:
            mock.return_value = MOCK_WORKFLOW
            response = client.get(
                "/api/workflows/workflow-1",
                headers=auth_headers
            )
            assert response.status_code == 200
            data = response.json()
            assert data["id"] == "workflow-1"

    def test_get_nonexistent_workflow_returns_404(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """존재하지 않는 워크플로우 조회 시 404 반환"""
        with patch("app.services.workflow.workflow_service.get_workflow") as mock:
            mock.return_value = None
            response = client.get(
                "/api/workflows/00000000-0000-0000-0000-000000000000",
                headers=auth_headers
            )
            assert response.status_code == 404


class TestUpdateWorkflow:
    """PATCH /api/workflows/:id - 워크플로우 수정"""

    def test_update_workflow_name(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """워크플로우 이름 수정"""
        with patch("app.services.workflow.workflow_service.update_workflow") as mock:
            mock.return_value = {
                **MOCK_WORKFLOW,
                "name": "새 이름",
            }
            response = client.patch(
                "/api/workflows/workflow-1",
                headers=auth_headers,
                json={"name": "새 이름"}
            )
            assert response.status_code == 200
            assert response.json()["name"] == "새 이름"

    def test_update_workflow_nodes(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """워크플로우 노드 수정"""
        nodes = [
            {
                "id": "node-1",
                "type": "agent",
                "position": {"x": 100, "y": 100},
                "data": {
                    "type": "agent",
                    "name": "테스트 에이전트",
                    "description": "설명",
                    "prompt": "프롬프트",
                    "tools": ["Read", "Write"],
                    "model": "sonnet"
                }
            }
        ]
        with patch("app.services.workflow.workflow_service.update_workflow") as mock:
            mock.return_value = {
                **MOCK_WORKFLOW,
                "nodes": nodes,
            }
            response = client.patch(
                "/api/workflows/workflow-1",
                headers=auth_headers,
                json={"nodes": nodes}
            )
            assert response.status_code == 200
            assert len(response.json()["nodes"]) == 1


class TestDeleteWorkflow:
    """DELETE /api/workflows/:id - 워크플로우 삭제"""

    def test_delete_own_workflow(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """내 워크플로우 삭제 성공"""
        with patch("app.services.workflow.workflow_service.delete_workflow") as mock:
            mock.return_value = True
            response = client.delete(
                "/api/workflows/workflow-1",
                headers=auth_headers
            )
            assert response.status_code == 200
            assert response.json()["success"] is True


class TestExportWorkflow:
    """POST /api/workflows/:id/export - 워크플로우 Export"""

    def test_export_workflow_as_markdown(
        self, client: TestClient, auth_headers: dict[str, str], mock_auth_service: None
    ) -> None:
        """워크플로우를 마크다운으로 Export"""
        with patch("app.services.workflow.workflow_service.export_workflow") as mock:
            mock.return_value = {
                "filename": "test.zip",
                "files": [
                    {"path": ".claude/agents/test.md", "content": "# test"}
                ]
            }
            response = client.post(
                "/api/workflows/workflow-1/export",
                headers=auth_headers,
                json={"format": "markdown"}
            )
            assert response.status_code == 200
            data = response.json()
            assert "filename" in data
            assert "files" in data
            assert len(data["files"]) > 0
