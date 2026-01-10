"""
템플릿 API 테스트 (RED 상태 - 구현 전 테스트)

T0.5.2: 테스트 스켈레톤 작성
Phase 3에서 구현 예정
"""

import pytest
from fastapi.testclient import TestClient


class TestListTemplates:
    """GET /api/templates - 템플릿 갤러리 조회"""

    def test_list_templates_public_access(self, client: TestClient) -> None:
        """비로그인 사용자도 템플릿 목록 조회 가능"""
        response = client.get("/api/templates")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "total" in data

    def test_list_templates_filter_by_category(
        self, client: TestClient
    ) -> None:
        """카테고리별 필터링"""
        response = client.get("/api/templates?category=general")
        assert response.status_code == 200

    def test_list_templates_search(self, client: TestClient) -> None:
        """검색 기능"""
        response = client.get("/api/templates?search=backend")
        assert response.status_code == 200

    def test_list_templates_official_only(self, client: TestClient) -> None:
        """공식 템플릿만 필터링"""
        response = client.get("/api/templates?official_only=true")
        assert response.status_code == 200


class TestGetTemplate:
    """GET /api/templates/:id - 템플릿 상세 조회"""

    def test_get_template_public_access(self, client: TestClient) -> None:
        """비로그인 사용자도 템플릿 상세 조회 가능"""
        # 템플릿 ID는 시드 데이터에서 가져와야 함
        # 이 테스트는 시드 데이터가 있을 때 통과
        pass

    def test_get_nonexistent_template_returns_404(
        self, client: TestClient
    ) -> None:
        """존재하지 않는 템플릿 조회 시 404 반환"""
        response = client.get(
            "/api/templates/00000000-0000-0000-0000-000000000000"
        )
        assert response.status_code == 404


class TestUseTemplate:
    """POST /api/templates/:id/use - 템플릿으로 워크플로우 생성"""

    def test_use_template_creates_workflow(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """템플릿 사용 시 새 워크플로우 생성"""
        # 템플릿 ID는 시드 데이터에서 가져와야 함
        pass

    def test_use_template_without_token_returns_401(
        self, client: TestClient
    ) -> None:
        """비로그인 사용자는 템플릿 사용 불가"""
        response = client.post(
            "/api/templates/00000000-0000-0000-0000-000000000000/use",
            json={}
        )
        assert response.status_code == 401


class TestCreateTemplate:
    """POST /api/templates - 템플릿 생성"""

    def test_create_template_from_workflow(
        self, client: TestClient, auth_headers: dict[str, str]
    ) -> None:
        """워크플로우를 템플릿으로 저장"""
        response = client.post(
            "/api/templates",
            headers=auth_headers,
            json={
                "name": "내 템플릿",
                "description": "설명",
                "category": "custom",
                "nodes": [
                    {
                        "id": "agent-1",
                        "type": "agent",
                        "position": {"x": 0, "y": 0},
                        "data": {
                            "type": "agent",
                            "name": "test-agent",
                            "description": "테스트",
                            "prompt": "테스트 프롬프트",
                            "tools": [],
                            "model": "sonnet"
                        }
                    }
                ],
                "edges": []
            }
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "내 템플릿"
        assert data["is_official"] is False

    def test_create_template_without_token_returns_401(
        self, client: TestClient
    ) -> None:
        """비로그인 사용자는 템플릿 생성 불가"""
        response = client.post(
            "/api/templates",
            json={"name": "테스트", "nodes": [], "edges": []}
        )
        assert response.status_code == 401


class TestListCategories:
    """GET /api/templates/categories - 카테고리 목록"""

    def test_list_categories(self, client: TestClient) -> None:
        """카테고리 목록 조회"""
        response = client.get("/api/templates/categories")
        assert response.status_code == 200
        data = response.json()
        assert "categories" in data
        assert isinstance(data["categories"], list)
