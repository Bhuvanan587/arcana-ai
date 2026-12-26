"""Shared prompt scaffolding for the three ARCANA operations.

Prompts live in the service layer and are provider-neutral: any provider
adapter (DeepRelay/DeepSeek or another OpenAI-compatible service) can reuse
them unchanged. Nothing here performs network access.
"""

from __future__ import annotations

#: Role instruction shared by every operation.
SYSTEM_PROMPT = (
    "You are ARCANA, a precise AI code intelligence engine. "
    "You transform source code exactly as instructed and never add "
    "conversational filler. Never execute code, never invent APIs, and never "
    "claim a result you cannot verify."
)

#: The structured output contract the model must follow.
OUTPUT_CONTRACT = """Return your answer as a single JSON object with exactly these keys:
{"code": "<the complete resulting source code>", "explanation": "<one or two plain sentences describing what you changed>", "warnings": ["<short assumption or limitation>"]}

Rules:
- "code" contains only source code: complete, ready to use, with no markdown fences and no commentary.
- "explanation" is at most two sentences.
- "warnings" is an empty array when there is nothing to report.
- Output the JSON object only — no markdown, no preamble, no trailing text."""


def wrap_source_code(source_code: str) -> str:
    """Embed the user's source code in a fenced block for the prompt."""
    return f"Source code:\n```\n{source_code}\n```"
