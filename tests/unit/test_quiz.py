"""Unit tests for the quiz generation tool.

Tests are deterministic (no LLM calls). The tool extracts quiz material
from SAMPLE_NOTES based on keyword matching.
"""

from graph.tools.quiz import generate_quiz


def test_generate_quiz_finds_matching_content():
    """generate_quiz should return quiz material for a matching topic."""
    result = generate_quiz.invoke({"topic": "machine learning"})
    assert "Machine Learning" in result
    assert "Key facts to quiz on" in result


def test_generate_quiz_returns_message_when_not_found():
    """generate_quiz should return a helpful message when no notes match."""
    result = generate_quiz.invoke({"topic": "quantum physics"})
    assert "No notes found" in result
    assert "Machine Learning" in result  # Should suggest available topics


def test_generate_quiz_searches_multiple_fields():
    """generate_quiz should match on subject and tags, not just title."""
    # Search by subject
    result = generate_quiz.invoke({"topic": "biology"})
    assert "Photosynthesis" in result or "Cell Structure" in result

    # Search by tag
    result = generate_quiz.invoke({"topic": "algebra"})
    assert "Quadratic" in result


def test_generate_quiz_includes_key_facts():
    """generate_quiz should extract key facts from note content."""
    result = generate_quiz.invoke({"topic": "photosynthesis"})
    # These are bullet-point facts from the photosynthesis note
    assert "Calvin cycle" in result
    assert "thylakoid" in result.lower() or "light" in result.lower()


def test_generate_quiz_includes_question_type_suggestions():
    """generate_quiz should suggest question types to guide the LLM."""
    result = generate_quiz.invoke({"topic": "French Revolution"})
    assert "question types" in result.lower()


def test_generate_quiz_returns_multiple_notes():
    """generate_quiz should return material from all matching notes."""
    result = generate_quiz.invoke({"topic": "biology"})
    # Biology matches both Photosynthesis and Cell Structure notes
    assert "Photosynthesis" in result
    assert "Cell Structure" in result
