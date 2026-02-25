"""Workflow service using Supabase."""

from datetime import datetime
import re
from typing import Any

from app.core.supabase import get_supabase_admin_client
from app.schemas.workflow import (
    WorkflowCreate,
    WorkflowUpdate,
    WorkflowNode,
    WorkflowEdge,
)

_SAFE_FILENAME_CHARS = re.compile(r"[^\w.-]+", flags=re.UNICODE)
_SAFE_PATH_CHARS = re.compile(r"[^\w.-]+", flags=re.UNICODE)


def _sanitize_filename(value: str, default: str, max_length: int = 120) -> str:
    """Return a safe filename stem without path traversal characters."""
    text = str(value or "").replace("/", " ").replace("\\", " ").replace("..", " ")
    text = _SAFE_FILENAME_CHARS.sub("_", text).strip(" .-_")
    if not text:
        text = default
    return text[:max_length]


def _sanitize_path_component(value: str, default: str, max_length: int = 80) -> str:
    """Return a safe single path component."""
    text = str(value or "").replace("/", " ").replace("\\", " ").replace("..", " ")
    text = _SAFE_PATH_CHARS.sub("_", text).strip(" .-_")
    if not text:
        text = default
    return text[:max_length]


class WorkflowService:
    """Workflow CRUD service."""

    @property
    def client(self):
        """Lazy load Supabase admin client."""
        return get_supabase_admin_client()

    def list_workflows(
        self,
        user_id: str,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        """
        사용자의 워크플로우 목록 조회.

        Returns:
            (워크플로우 목록, 전체 개수)
        """
        offset = (page - 1) * page_size

        # 전체 개수 조회
        count_response = (
            self.client.table("cf_workflows")
            .select("id", count="exact")
            .eq("user_id", user_id)
            .execute()
        )
        total = count_response.count or 0

        # 목록 조회
        response = (
            self.client.table("cf_workflows")
            .select("id, name, description, nodes, is_public, created_at, updated_at")
            .eq("user_id", user_id)
            .order("updated_at", desc=True)
            .range(offset, offset + page_size - 1)
            .execute()
        )

        # node_count 추가
        items = []
        for item in response.data or []:
            nodes = item.get("nodes") or []
            items.append({
                "id": item["id"],
                "name": item["name"],
                "description": item.get("description"),
                "node_count": len(nodes),
                "is_public": item.get("is_public", False),
                "created_at": item["created_at"],
                "updated_at": item["updated_at"],
            })

        return items, total

    def get_workflow(self, workflow_id: str, user_id: str) -> dict | None:
        """
        워크플로우 상세 조회.

        Args:
            workflow_id: 워크플로우 ID
            user_id: 사용자 ID (소유권 확인)

        Returns:
            워크플로우 데이터 또는 None
        """
        response = (
            self.client.table("cf_workflows")
            .select("*")
            .eq("id", workflow_id)
            .eq("user_id", user_id)
            .single()
            .execute()
        )
        return response.data

    def create_workflow(self, user_id: str, data: WorkflowCreate) -> dict:
        """
        새 워크플로우 생성.

        Args:
            user_id: 사용자 ID
            data: 생성 데이터

        Returns:
            생성된 워크플로우
        """
        workflow_data = {
            "user_id": user_id,
            "name": data.name or "새 워크플로우",
            "description": data.description,
            "nodes": [node.model_dump() for node in data.nodes],
            "edges": [edge.model_dump() for edge in data.edges],
            "is_public": False,
        }

        response = (
            self.client.table("cf_workflows")
            .insert(workflow_data)
            .execute()
        )
        return response.data[0]

    def update_workflow(
        self, workflow_id: str, user_id: str, data: WorkflowUpdate
    ) -> dict | None:
        """
        워크플로우 수정.

        Args:
            workflow_id: 워크플로우 ID
            user_id: 사용자 ID
            data: 수정 데이터

        Returns:
            수정된 워크플로우 또는 None
        """
        update_data: dict[str, Any] = {}

        if data.name is not None:
            update_data["name"] = data.name
        if data.description is not None:
            update_data["description"] = data.description
        if data.nodes is not None:
            update_data["nodes"] = [node.model_dump() for node in data.nodes]
        if data.edges is not None:
            update_data["edges"] = [edge.model_dump() for edge in data.edges]
        if data.is_public is not None:
            update_data["is_public"] = data.is_public

        if not update_data:
            return self.get_workflow(workflow_id, user_id)

        response = (
            self.client.table("cf_workflows")
            .update(update_data)
            .eq("id", workflow_id)
            .eq("user_id", user_id)
            .execute()
        )
        return response.data[0] if response.data else None

    def delete_workflow(self, workflow_id: str, user_id: str) -> bool:
        """
        워크플로우 삭제.

        Args:
            workflow_id: 워크플로우 ID
            user_id: 사용자 ID

        Returns:
            삭제 성공 여부
        """
        response = (
            self.client.table("cf_workflows")
            .delete()
            .eq("id", workflow_id)
            .eq("user_id", user_id)
            .execute()
        )
        return len(response.data) > 0 if response.data else False

    def export_workflow(
        self, workflow_id: str, user_id: str, format: str = "markdown"
    ) -> dict | None:
        """
        워크플로우를 파일로 내보내기.

        Args:
            workflow_id: 워크플로우 ID
            user_id: 사용자 ID
            format: 내보내기 형식 ("markdown" | "json")

        Returns:
            내보내기 결과
        """
        workflow = self.get_workflow(workflow_id, user_id)
        if not workflow:
            return None

        files = []
        nodes = workflow.get("nodes") or []

        if format == "markdown":
            # 각 에이전트 노드를 마크다운 파일로 변환
            for node in nodes:
                if node.get("type") == "agent" or node.get("data", {}).get("type") == "agent":
                    node_data = node.get("data", {})
                    name = node_data.get("name", "unnamed")
                    safe_name = _sanitize_path_component(name, default="unnamed")
                    description = node_data.get("description", "")
                    prompt = node_data.get("prompt", "")
                    tools = node_data.get("tools", [])
                    model = node_data.get("model", "sonnet")

                    content = f"""# {name}

{description}

## 도구

{', '.join(tools) if tools else '없음'}

## 모델

{model}

## 프롬프트

{prompt}
"""
                    files.append({
                        "path": f".claude/agents/{safe_name}.md",
                        "content": content,
                    })

        workflow_name = _sanitize_filename(workflow.get("name", "workflow"), default="workflow")

        return {
            "filename": f"{workflow_name}.zip",
            "files": files,
        }

    def validate_workflow(self, workflow_id: str, user_id: str) -> dict:
        """
        워크플로우 유효성 검사.

        Args:
            workflow_id: 워크플로우 ID
            user_id: 사용자 ID

        Returns:
            유효성 검사 결과
        """
        workflow = self.get_workflow(workflow_id, user_id)
        if not workflow:
            return {
                "valid": False,
                "errors": ["워크플로우를 찾을 수 없습니다."],
                "warnings": [],
            }

        errors = []
        warnings = []

        nodes = workflow.get("nodes") or []
        edges = workflow.get("edges") or []

        # 노드 검사
        if not nodes:
            warnings.append("워크플로우에 노드가 없습니다.")

        node_ids = set()
        for node in nodes:
            node_id = node.get("id")
            if node_id in node_ids:
                errors.append(f"중복된 노드 ID: {node_id}")
            node_ids.add(node_id)

            node_data = node.get("data", {})
            if not node_data.get("name"):
                errors.append(f"노드 {node_id}에 이름이 없습니다.")

            if node_data.get("type") == "agent" and not node_data.get("prompt"):
                warnings.append(f"에이전트 노드 {node_id}에 프롬프트가 없습니다.")

        # 엣지 검사
        for edge in edges:
            source = edge.get("source")
            target = edge.get("target")

            if source not in node_ids:
                errors.append(f"엣지의 source 노드가 존재하지 않습니다: {source}")
            if target not in node_ids:
                errors.append(f"엣지의 target 노드가 존재하지 않습니다: {target}")
            if source == target:
                errors.append(f"자기 자신을 참조하는 엣지: {source}")

        return {
            "valid": len(errors) == 0,
            "errors": errors,
            "warnings": warnings,
        }


# Singleton instance
workflow_service = WorkflowService()
