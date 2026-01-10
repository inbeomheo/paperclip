"""
워크플로우 API 테스트 (RED 상태 - 구현 전 테스트)

T0.5.2: 테스트 스켈레톤 작성
Phase 2에서 구현 예정
"""

import pytest
from fastapi.testclient import TestClient


class TestListWorkflows:
    """GET /api/workflows - 워크플로우 목록 조회"""

    def test_list_workflows_without_token_returns_401(
        self, client: TestClient
    ) -> None:
        """토큰 없이 요청 시 401 반환"""
        response = client.get("/api/workflows")
        assert response.status_code == 401

    def test_list_workflows_returns_paginated_response(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """워크플로우 목록은 페이지네이션된 응답 반환"""
        response = client.get("/api/workflows", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "total" in data
        assert "page" in data
        assert "page_size" in data
        assert "total_pages" in data

    def test_list_workflows_pagination(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """페이지네이션 파라미터 동작 확인"""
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
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """기본 이름으로 워크플로우 생성"""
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
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """사용자 지정 이름으로 워크플로우 생성"""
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
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """내 워크플로우 조회 성공"""
        # 먼저 워크플로우 생성
        create_response = client.post(
            "/api/workflows",
            headers=auth_headers,
            json={"name": "테스트"}
        )
        workflow_id = create_response.json()["id"]

        # 조회
        response = client.get(
            f"/api/workflows/{workflow_id}",
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == workflow_id

    def test_get_nonexistent_workflow_returns_404(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """존재하지 않는 워크플로우 조회 시 404 반환"""
        response = client.get(
            "/api/workflows/00000000-0000-0000-0000-000000000000",
            headers=auth_headers
        )
        assert response.status_code == 404


class TestUpdateWorkflow:
    """PATCH /api/workflows/:id - 워크플로우 수정"""

    def test_update_workflow_name(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """워크플로우 이름 수정"""
        # 생성
        create_response = client.post(
            "/api/workflows",
            headers=auth_headers,
            json={"name": "원래 이름"}
        )
        workflow_id = create_response.json()["id"]

        # 수정
        response = client.patch(
            f"/api/workflows/{workflow_id}",
            headers=auth_headers,
            json={"name": "새 이름"}
        )
        assert response.status_code == 200
        assert response.json()["name"] == "새 이름"

    def test_update_workflow_nodes(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """워크플로우 노드 수정"""
        # 생성
        create_response = client.post(
            "/api/workflows",
            headers=auth_headers,
            json={}
        )
        workflow_id = create_response.json()["id"]

        # 노드 추가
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
        response = client.patch(
            f"/api/workflows/{workflow_id}",
            headers=auth_headers,
            json={"nodes": nodes}
        )
        assert response.status_code == 200
        assert len(response.json()["nodes"]) == 1


class TestDeleteWorkflow:
    """DELETE /api/workflows/:id - 워크플로우 삭제"""

    def test_delete_own_workflow(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """내 워크플로우 삭제 성공"""
        # 생성
        create_response = client.post(
            "/api/workflows",
            headers=auth_headers,
            json={}
        )
        workflow_id = create_response.json()["id"]

        # 삭제
        response = client.delete(
            f"/api/workflows/{workflow_id}",
            headers=auth_headers
        )
        assert response.status_code == 200
        assert response.json()["success"] is True

        # 삭제 확인
        get_response = client.get(
            f"/api/workflows/{workflow_id}",
            headers=auth_headers
        )
        assert get_response.status_code == 404


class TestExportWorkflow:
    """POST /api/workflows/:id/export - 워크플로우 Export"""

    def test_export_workflow_as_markdown(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """워크플로우를 마크다운으로 Export"""
        # 생성
        create_response = client.post(
            "/api/workflows",
            headers=auth_headers,
            json={
                "name": "Export 테스트",
                "nodes": [
                    {
                        "id": "agent-1",
                        "type": "agent",
                        "position": {"x": 0, "y": 0},
                        "data": {
                            "type": "agent",
                            "name": "backend-specialist",
                            "description": "백엔드 전문가",
                            "prompt": "당신은 백엔드 전문가입니다.",
                            "tools": ["Read", "Write", "Bash"],
                            "model": "sonnet"
                        }
                    }
                ]
            }
        )
        workflow_id = create_response.json()["id"]

        # Export
        response = client.post(
            f"/api/workflows/{workflow_id}/export",
            headers=auth_headers,
            json={"format": "markdown"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "filename" in data
        assert "files" in data
        assert len(data["files"]) > 0
