"""Base class for all modular RescueNet AI agents."""

from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Any, Dict

from app.models.schemas import AgentRunResult


class BaseRescueAgent(ABC):
    agent_id: str
    name: str
    role: str

    def _timestamp(self) -> str:
        return datetime.now(timezone.utc).isoformat()

    def build_result(
        self,
        task: str,
        summary: str,
        details: Dict[str, Any],
        status: str = "Completed",
        mode: str = "modular_python",
    ) -> AgentRunResult:
        return AgentRunResult(
            agent_id=self.agent_id,
            agent_name=self.name,
            role=self.role,
            status=status,
            task=task,
            summary=summary,
            details=details,
            timestamp=self._timestamp(),
            mode=mode,
        )

    @abstractmethod
    def run(self, context: Dict[str, Any]) -> AgentRunResult:
        """Execute this agent's reasoning step against shared workflow context."""
        raise NotImplementedError
