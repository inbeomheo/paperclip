"""Workflow service tests."""

from app.services.workflow import WorkflowService


def test_export_workflow_sanitizes_filename_and_agent_paths() -> None:
    service = WorkflowService()
    service.get_workflow = lambda workflow_id, user_id: {
        "name": "../my/workflow..",
        "nodes": [
            {
                "type": "agent",
                "data": {
                    "type": "agent",
                    "name": "../ops/agent\\prod",
                    "description": "desc",
                    "prompt": "prompt",
                    "tools": ["Read"],
                    "model": "sonnet",
                },
            }
        ],
    }

    result = service.export_workflow("workflow-1", "user-1")

    assert result is not None
    assert result["filename"] == "my_workflow.zip"
    assert result["files"][0]["path"] == ".claude/agents/ops_agent_prod.md"


def test_export_workflow_uses_safe_defaults_for_empty_names() -> None:
    service = WorkflowService()
    service.get_workflow = lambda workflow_id, user_id: {
        "name": "..//",
        "nodes": [
            {
                "type": "agent",
                "data": {
                    "type": "agent",
                    "name": "   ",
                    "description": "",
                    "prompt": "",
                    "tools": [],
                    "model": "sonnet",
                },
            }
        ],
    }

    result = service.export_workflow("workflow-2", "user-2")

    assert result is not None
    assert result["filename"] == "workflow.zip"
    assert result["files"][0]["path"] == ".claude/agents/unnamed.md"
