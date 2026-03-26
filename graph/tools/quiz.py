"""Quiz generation tool for StudyBuddy.

Extracts key facts from study notes and structures them as quiz material.
The LLM uses this material to conduct interactive quizzes with students.
"""

from langchain_core.runnables import RunnableConfig
from langchain_core.tools import tool

from graph.logging import get_correlation_context, get_logger
from graph.tools.notes import SAMPLE_NOTES

logger = get_logger("tools.quiz")


def _extract_key_facts(note: dict) -> list[str]:
    """Extract key facts from a note's content for quiz generation.

    Parses bullet points and key statements from the note content.
    """
    facts = []
    for line in note["content"].strip().split("\n"):
        line = line.strip()
        if not line:
            continue
        # Capture bullet points (key facts)
        if line.startswith("- ") or line.startswith("* "):
            facts.append(line.lstrip("-* ").strip())
        # Capture numbered items (e.g., "1. Light-dependent reactions...")
        elif len(line) > 2 and line[0].isdigit() and line[1] in (".", ")"):
            facts.append(line[2:].strip())
        # Capture lines with colons (definitions)
        elif ":" in line and len(line) < 200:
            facts.append(line)
    return facts


@tool
def generate_quiz(topic: str, config: RunnableConfig | None = None) -> str:
    """Generate quiz material from study notes to help with knowledge retention.

    Use this tool when the student wants to test their knowledge, be quizzed,
    practice with flashcards, or review what they've studied. Returns key facts
    and concepts from their notes that you can use to formulate quiz questions.

    Args:
        topic: The topic to generate a quiz for - a subject, keyword, or concept.
        config: LangGraph runtime config (auto-injected, not exposed to LLM).

    Returns:
        Quiz source material from the student's notes, or a message if no notes found.
    """
    ctx = get_correlation_context(config)
    logger.info("generate_quiz called", extra={"context": {**ctx, "topic": topic}})

    try:
        topic_lower = topic.lower()
        matching_notes = []

        for note in SAMPLE_NOTES:
            searchable = (
                note["title"].lower()
                + " "
                + note["content"].lower()
                + " "
                + note["subject"].lower()
                + " "
                + " ".join(note["tags"]).lower()
            )

            if any(word in searchable for word in topic_lower.split()):
                matching_notes.append(note)

        if not matching_notes:
            logger.info(
                "No matching notes for quiz",
                extra={"context": {**ctx, "topic": topic}},
            )
            return (
                f"No notes found on '{topic}'. The student has notes on: "
                "Machine Learning, The French Revolution, Photosynthesis, "
                "Quadratic Equations, and Cell Structure. "
                "Try asking about one of these topics."
            )

        # Build quiz material from matching notes
        sections = []
        for note in matching_notes:
            facts = _extract_key_facts(note)
            section = f"## Quiz Material: {note['title']}\n"
            section += f"**Subject:** {note['subject']}\n\n"

            if facts:
                section += "**Key facts to quiz on:**\n"
                for fact in facts:
                    section += f"- {fact}\n"
            else:
                section += "**Source content:**\n"
                section += note["content"].strip() + "\n"

            section += (
                "\n**Suggested question types:** "
                "definition, comparison, application, cause-and-effect"
            )
            sections.append(section)

        logger.info(
            "generate_quiz completed",
            extra={"context": {**ctx, "topic": topic, "match_count": len(matching_notes)}},
        )
        return "\n\n---\n\n".join(sections)

    except Exception:
        logger.error(
            "generate_quiz failed",
            extra={"context": {**ctx, "topic": topic}},
            exc_info=True,
        )
        raise
