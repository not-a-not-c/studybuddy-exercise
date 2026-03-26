"""Unit tests for structured logging module.

Tests the JSON formatter, correlation context extraction, and setup idempotency.
"""

import json
import logging

from graph.logging import JSONFormatter, get_correlation_context, get_logger, setup_logging


def test_json_formatter_produces_valid_json():
    """JSONFormatter output should be parseable as JSON with expected keys."""
    formatter = JSONFormatter()
    record = logging.LogRecord(
        name="studybuddy.test",
        level=logging.INFO,
        pathname="test.py",
        lineno=1,
        msg="test message",
        args=None,
        exc_info=None,
    )
    output = formatter.format(record)
    parsed = json.loads(output)

    assert parsed["level"] == "INFO"
    assert parsed["logger"] == "studybuddy.test"
    assert parsed["message"] == "test message"
    assert "timestamp" in parsed


def test_json_formatter_includes_context():
    """JSONFormatter should merge context dict into the log entry."""
    formatter = JSONFormatter()
    record = logging.LogRecord(
        name="studybuddy.test",
        level=logging.INFO,
        pathname="test.py",
        lineno=1,
        msg="tool called",
        args=None,
        exc_info=None,
    )
    record.context = {"thread_id": "abc-123", "user_id": "user-42"}
    output = formatter.format(record)
    parsed = json.loads(output)

    assert parsed["thread_id"] == "abc-123"
    assert parsed["user_id"] == "user-42"


def test_json_formatter_includes_exception():
    """JSONFormatter should include exception info when present."""
    formatter = JSONFormatter()
    try:
        raise ValueError("test error")
    except ValueError:
        import sys

        exc_info = sys.exc_info()

    record = logging.LogRecord(
        name="studybuddy.test",
        level=logging.ERROR,
        pathname="test.py",
        lineno=1,
        msg="something failed",
        args=None,
        exc_info=exc_info,
    )
    output = formatter.format(record)
    parsed = json.loads(output)

    assert "exception" in parsed
    assert "ValueError" in parsed["exception"]
    assert "test error" in parsed["exception"]


def test_get_correlation_context_extracts_ids():
    """get_correlation_context should extract thread_id, run_id, user_id from config."""
    config = {
        "configurable": {"thread_id": "t-123", "user_id": "u-456"},
        "run_id": "run-789",
    }
    ctx = get_correlation_context(config)

    assert ctx["thread_id"] == "t-123"
    assert ctx["user_id"] == "u-456"
    assert ctx["run_id"] == "run-789"


def test_get_correlation_context_handles_missing_config():
    """get_correlation_context should return 'unknown' defaults for None/empty config."""
    assert get_correlation_context(None) == {
        "thread_id": "unknown",
        "run_id": "unknown",
        "user_id": "unknown",
    }
    assert get_correlation_context({}) == {
        "thread_id": "unknown",
        "run_id": "unknown",
        "user_id": "unknown",
    }


def test_setup_logging_is_idempotent():
    """Calling setup_logging() multiple times should not duplicate handlers."""
    logger1 = setup_logging()
    handler_count = len(logger1.handlers)

    logger2 = setup_logging()
    assert len(logger2.handlers) == handler_count
    assert logger1 is logger2


def test_get_logger_returns_child_logger():
    """get_logger should return a logger under the studybuddy namespace."""
    logger = get_logger("tools.notes")
    assert logger.name == "studybuddy.tools.notes"
