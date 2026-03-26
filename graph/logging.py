"""Structured logging for StudyBuddy.

Provides JSON-formatted logging with request correlation via LangGraph's
RunnableConfig. All logs go to stdout for container-friendly aggregation.

Usage:
    from graph.logging import get_logger, get_correlation_context

    logger = get_logger(__name__)

    # In tools (config is auto-injected by LangGraph):
    ctx = get_correlation_context(config)
    logger.info("tool called", extra={"context": {**ctx, "query": query}})
"""

import json
import logging
import os
import sys
from typing import Any


class JSONFormatter(logging.Formatter):
    """Formats log records as single-line JSON for machine parsing."""

    def format(self, record: logging.LogRecord) -> str:
        entry: dict[str, Any] = {
            "timestamp": self.formatTime(record, self.datefmt),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }

        if hasattr(record, "context") and isinstance(record.context, dict):
            entry.update(record.context)

        if record.exc_info and record.exc_info[0]:
            entry["exception"] = self.formatException(record.exc_info)

        return json.dumps(entry, default=str)


def setup_logging() -> logging.Logger:
    """Configure the studybuddy logger with JSON output to stdout.

    Reads LOG_LEVEL from environment (default: INFO). Idempotent -- safe
    to call multiple times.

    Returns:
        The root studybuddy logger.
    """
    logger = logging.getLogger("studybuddy")

    if logger.handlers:
        return logger

    level = os.environ.get("LOG_LEVEL", "INFO").upper()
    logger.setLevel(getattr(logging, level, logging.INFO))

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JSONFormatter())
    logger.addHandler(handler)

    # Prevent propagation to root logger (avoids duplicate output)
    logger.propagate = False

    return logger


def get_logger(name: str) -> logging.Logger:
    """Return a child logger under the studybuddy namespace.

    Args:
        name: Logger name suffix (e.g., "tools.notes" -> "studybuddy.tools.notes").
    """
    return logging.getLogger(f"studybuddy.{name}")


def get_correlation_context(config: dict | None = None) -> dict[str, str]:
    """Extract correlation IDs from a LangGraph RunnableConfig.

    Args:
        config: RunnableConfig dict passed through the LangGraph execution chain.
            Contains configurable.thread_id, configurable.user_id, and run_id.

    Returns:
        Dict with thread_id, run_id, and user_id (defaults to "unknown" if absent).
    """
    if not config:
        return {"thread_id": "unknown", "run_id": "unknown", "user_id": "unknown"}

    configurable = config.get("configurable", {})
    return {
        "thread_id": configurable.get("thread_id", "unknown"),
        "run_id": str(config.get("run_id", "unknown")),
        "user_id": configurable.get("user_id", "unknown"),
    }
