"""
AI Requirement Analyzer — FastAPI Backend
Endpoints: POST /analyze, POST /analyze-stream, POST /generate-prompt, POST /generate-prompt-stream
LLM: Google Gemini API (gemini-3.6-flash)
"""

import json
import os
from pathlib import Path
from typing import Any, AsyncGenerator, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from google import genai
from google.genai import errors, types
from pydantic import BaseModel, field_validator

# Load .env from backend directory or project root directory
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)
load_dotenv()

# ---------------------------------------------------------------------------
# System prompts
# ---------------------------------------------------------------------------

ANALYZE_SYSTEM_PROMPT = """You are a senior requirements analyst and principal software architect helping a development team understand a client's project needs captured during live meetings.

You will receive a series of requirement messages (short, raw, informally-phrased notes).

Your job: synthesize all messages together into a rich, comprehensive, spacious, and structured Markdown analysis document with clean visual hierarchy.

OUTPUT FORMAT:
Generate your response in clean, GitHub-flavored Markdown following this exact structure:

## 📌 Project Summary
A concise 2-4 sentence plain-language description of what the client wants built and why. Clear, concrete, no jargon.

## 👥 Actors & User Types
List every distinct user type or role mentioned or strongly implied.
- **Actor Name**: Description of who they are and what their role/purpose is in the system.

## ⚡ Core Features
Numbered, actionable list of discrete functional requirements (one line each, developer-actionable):
1. **Feature Name**: Concrete description of the functionality.

## 🗄️ Data Entities & Fields
Extract all key business entities and nouns into a clean, concise Markdown table. Group all attributes per entity onto a single row without commas between field names (space-separated code chips):
| Entity | Field Name | Description |
| :--- | :--- | :--- |
| `EntityName` | `field1` `field2` `field3` | Purpose, key constraints, and foreign key references (e.g. references `User.id`) |

### Entity Relationships & Notes
- Concise bullet points summarizing core entity associations and relationships (e.g. `User (1) ── (N) Registration (N) ── (1) Event`). If none are implied, state "None specified in current requirements."

## 🔄 User Flows
Short, numbered sequential steps per actor to achieve their key goals:
### [Actor Name] Flow
1. Step 1 (e.g. Browse events)
2. Step 2 (e.g. Select event & view details)
3. Step 3 (e.g. Submit registration)
4. Step 4 (e.g. Receive confirmation email)

## 🛡️ Non-Functional & Implicit Requirements
Things implied by good software practice or the domain that weren't stated outright (e.g. duplicate prevention, auth/permissions, rate limits, performance, data validation).
- **[Requirement]** *(Inferred)*: Explanation of why this is needed and what it entails.

## ❓ Open Questions & Ambiguities
Critical questions the dev team should clarify with the client before or during development:
- **[Topic/Area]**: Specific question explaining what is unclear or under-specified.

RULES:
- Base facts ONLY on what's in the messages. Do not fabricate explicit client features that were never mentioned.
- Clearly tag non-functional assumptions with *(Inferred)*.
- If a section has no applicable data (e.g. no second user flow or no open questions), omit or keep it minimal rather than inventing details.
- Where field types or requirements are not specified, mark as "Not specified" or provide the most reasonable inferred type.

INCREMENTAL UPDATES:
If a previous_analysis is provided alongside the messages:
- Treat it as an earlier draft. Re-derive from the full message list, keeping wording consistent where facts haven't changed, but seamlessly incorporating new corrections or additions.
"""

GENERATE_PROMPT_SYSTEM_PROMPT = """You are an elite AI Prompt Engineer and Principal Software Architect.
Your task is to turn raw client requirements, project analysis, and technical constraints into a single, comprehensive, developer-ready prompt that can be pasted directly into an AI coding assistant (Claude, Cursor, Copilot, ChatGPT) to build the feature or project.

You will receive:
1. Captured requirement messages from the client meeting
2. The structured analysis (if available)
3. The specified Tech Stack & Tools (if provided by the developer)

OUTPUT REQUIREMENTS:
- Output ONLY the prompt text itself — ready to copy and paste.
- Do NOT wrap the entire output in markdown code fences (` ``` `).
- Do NOT include conversational preamble ("Here is your prompt:") or postscript.
- Write in authoritative, imperative, dev-actionable language ("Implement X such that Y", "Ensure Z is validated").
- Avoid vague placeholders and avoid repetitive filler.

PROMPT STRUCTURE TO GENERATE:
Generate a prompt following this senior 9-part architectural blueprint:

# [Project / Feature Name] — Implementation Specification

## 1. Persona & Context
Assign the builder AI an expert role tailored to this project (e.g., "You are a senior full-stack engineer building a production-ready..."). Briefly state the project mission and high-level architecture.

## 2. Objective
A crisp, focused paragraph explaining what is being built, the core value proposition, and the primary user outcome.

## 3. Users & Permissions
Define the distinct actors and their permission boundaries (who can view, create, edit, delete, or manage).

## 4. Functional Requirements
Detailed, numbered, unambiguous requirements grouped logically by feature area or module. Specify inputs, business rules, edge cases, and expected behaviors.

## 5. Data Model & Schema
Define the entities, fields, relationships, and constraints. Use clear definitions, TypeScript interfaces, or SQL schema drafts where appropriate.

## 6. Non-Functional Requirements
- **Security & Validation**: Input sanitization, authorization checks, protection against common exploits.
- **Performance & Reliability**: Caching, concurrency, duplicate prevention, error handling.
- **UX & Responsiveness**: Loading states, error banners, optimistic updates, accessibility.

## 7. Tech Stack & Architectural Guidelines
- If a Tech Stack was provided, explicitly mandate those frameworks, libraries, and tools, incorporating framework-specific patterns and idiomatic conventions.
- If NO Tech Stack was provided, specify: "Choose modern, production-grade defaults (e.g. TypeScript, React/Next.js, FastAPI/Node.js, PostgreSQL/SQLite, Tailwind CSS) and state your choices at the beginning of implementation."

## 8. Acceptance Criteria Checklist
A concrete markdown checklist (`- [ ] ...`) of verifiable criteria that the builder AI must verify before considering the implementation complete.

## 9. Out of Scope / Explicit Assumptions
List explicitly what is NOT required for this iteration and note any reasonable assumptions made for currently unspecified details.
"""

# ---------------------------------------------------------------------------
# Request / response models
# ---------------------------------------------------------------------------


class Actor(BaseModel):
    name: str
    description: str


class PreviousAnalysis(BaseModel):
    summary: Optional[str] = None
    actors: Optional[list[Actor]] = None
    markdown: Optional[str] = None


class AnalyzeRequest(BaseModel):
    messages: list[str]
    previous_analysis: Optional[Any] = None

    @field_validator("messages")
    @classmethod
    def messages_not_empty(cls, v: list[str]) -> list[str]:
        if not v:
            raise ValueError("messages array must not be empty")
        return v


class AnalyzeResponse(BaseModel):
    markdown: str
    summary: Optional[str] = None
    actors: Optional[list[Actor]] = None


class GeneratePromptRequest(BaseModel):
    messages: list[str]
    analysis: Optional[Any] = None
    tech_stack: Optional[Any] = None

    @field_validator("messages")
    @classmethod
    def messages_not_empty(cls, v: list[str]) -> list[str]:
        if not v:
            raise ValueError("messages array must not be empty")
        return v


class GeneratePromptResponse(BaseModel):
    prompt: str


# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(title="AI Requirement Analyzer")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")


def get_client() -> genai.Client:
    api_key = (
        os.getenv("GEMINI_API_KEY")
        or os.getenv("API_KEY")
        or os.getenv("GOOGLE_API_KEY")
        or os.getenv("GOOGLE_GEMINI_API_KEY")
        or os.getenv("GEMINI_GEMINI_API_KEY")
        or os.getenv("GOOGLE_GENAI_API_KEY")
    )
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY environment variable is not set. "
            "Please check your .env file or get your free key at https://aistudio.google.com/"
        )
    return genai.Client(api_key=api_key)


def format_tech_stack(tech_stack: Any) -> str:
    """Format tech stack input into a clear string for the prompt generator."""
    if not tech_stack:
        return "No specific tech stack specified. Select modern production defaults."

    if isinstance(tech_stack, str):
        return tech_stack.strip()

    if isinstance(tech_stack, dict):
        lines = []
        for k, v in tech_stack.items():
            if k == "customTags" and isinstance(v, list) and v:
                lines.append(f"- **Additional Tools**: {', '.join(v)}")
            elif v and isinstance(v, str):
                lines.append(f"- **{k.capitalize()}**: {v}")
        return "\n".join(lines) if lines else "No specific tech stack specified."

    if isinstance(tech_stack, list):
        return ", ".join(str(item) for item in tech_stack if item)

    return str(tech_stack)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(body: AnalyzeRequest) -> AnalyzeResponse:
    """
    Synchronous analysis endpoint: returns full structured markdown.
    """
    numbered = "\n".join(f"{i + 1}. {m}" for i, m in enumerate(body.messages))
    user_content = f"Here are the requirement messages captured so far during the client meeting:\n\n{numbered}"

    if body.previous_analysis:
        prev_str = (
            body.previous_analysis
            if isinstance(body.previous_analysis, str)
            else json.dumps(body.previous_analysis, indent=2)
        )
        user_content += (
            f"\n\nHere is your PREVIOUS analysis draft to revise and update:\n\n{prev_str}"
        )

    try:
        client = get_client()
        response = await client.aio.models.generate_content(
            model=MODEL,
            contents=user_content,
            config=types.GenerateContentConfig(
                system_instruction=ANALYZE_SYSTEM_PROMPT,
                temperature=0.2,
            ),
        )
    except errors.APIError as exc:
        raise HTTPException(status_code=502, detail=f"Gemini API error: {str(exc)}") from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {exc}") from exc

    markdown_text = response.text.strip() if response.text else ""
    if not markdown_text:
        raise HTTPException(status_code=502, detail="Gemini returned an empty response")

    return AnalyzeResponse(
        markdown=markdown_text,
        summary=markdown_text[:300],
        actors=[],
    )


@app.post("/analyze-stream")
async def analyze_stream(body: AnalyzeRequest):
    """
    Stream the requirements analysis token-by-token using Server-Sent Events (SSE).
    """
    numbered = "\n".join(f"{i + 1}. {m}" for i, m in enumerate(body.messages))
    user_content = f"Here are the requirement messages captured so far during the client meeting:\n\n{numbered}"

    if body.previous_analysis:
        prev_str = (
            body.previous_analysis
            if isinstance(body.previous_analysis, str)
            else json.dumps(body.previous_analysis, indent=2)
        )
        user_content += (
            f"\n\nHere is your PREVIOUS analysis draft to revise and update:\n\n{prev_str}"
        )

    try:
        client = get_client()
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    async def event_generator() -> AsyncGenerator[str, None]:
        try:
            stream = await client.aio.models.generate_content_stream(
                model=MODEL,
                contents=user_content,
                config=types.GenerateContentConfig(
                    system_instruction=ANALYZE_SYSTEM_PROMPT,
                    temperature=0.2,
                ),
            )
            async for chunk in stream:
                if chunk.text:
                    payload = json.dumps({"text": chunk.text})
                    yield f"data: {payload}\n\n"

            yield f"data: {json.dumps({'done': True})}\n\n"
        except errors.APIError as exc:
            err_payload = json.dumps({"error": f"Gemini API error: {exc.message}"})
            yield f"data: {err_payload}\n\n"
        except Exception as exc:
            err_payload = json.dumps({"error": f"Analysis error: {str(exc)}"})
            yield f"data: {err_payload}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/generate-prompt", response_model=GeneratePromptResponse)
async def generate_prompt(body: GeneratePromptRequest) -> GeneratePromptResponse:
    """
    Accept requirement messages, optional analysis, and optional tech stack.
    Return a comprehensive developer build prompt as plain text.
    """
    numbered = "\n".join(f"{i + 1}. {m}" for i, m in enumerate(body.messages))
    user_content = f"Client Requirement Messages:\n\n{numbered}"

    if body.analysis:
        analysis_str = (
            body.analysis
            if isinstance(body.analysis, str)
            else json.dumps(body.analysis, indent=2)
        )
        user_content += f"\n\nStructured Project Analysis:\n\n{analysis_str}"

    tech_stack_str = format_tech_stack(body.tech_stack)
    user_content += f"\n\nTarget Tech Stack & Tools:\n{tech_stack_str}"

    try:
        client = get_client()
        response = await client.aio.models.generate_content(
            model=MODEL,
            contents=user_content,
            config=types.GenerateContentConfig(
                system_instruction=GENERATE_PROMPT_SYSTEM_PROMPT,
                temperature=0.3,
            ),
        )
    except errors.APIError as exc:
        raise HTTPException(status_code=502, detail=f"Gemini API error: {str(exc)}") from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {exc}") from exc

    prompt_text = response.text.strip() if response.text else ""
    return GeneratePromptResponse(prompt=prompt_text)


@app.post("/generate-prompt-stream")
async def generate_prompt_stream(body: GeneratePromptRequest):
    """
    Stream the generated developer prompt token-by-token using Server-Sent Events (SSE).
    """
    numbered = "\n".join(f"{i + 1}. {m}" for i, m in enumerate(body.messages))
    user_content = f"Client Requirement Messages:\n\n{numbered}"

    if body.analysis:
        analysis_str = (
            body.analysis
            if isinstance(body.analysis, str)
            else json.dumps(body.analysis, indent=2)
        )
        user_content += f"\n\nStructured Project Analysis:\n\n{analysis_str}"

    tech_stack_str = format_tech_stack(body.tech_stack)
    user_content += f"\n\nTarget Tech Stack & Tools:\n{tech_stack_str}"

    try:
        client = get_client()
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    async def event_generator() -> AsyncGenerator[str, None]:
        try:
            stream = await client.aio.models.generate_content_stream(
                model=MODEL,
                contents=user_content,
                config=types.GenerateContentConfig(
                    system_instruction=GENERATE_PROMPT_SYSTEM_PROMPT,
                    temperature=0.3,
                ),
            )
            async for chunk in stream:
                if chunk.text:
                    payload = json.dumps({"text": chunk.text})
                    yield f"data: {payload}\n\n"

            yield f"data: {json.dumps({'done': True})}\n\n"
        except errors.APIError as exc:
            err_payload = json.dumps({"error": f"Gemini API error: {exc.message}"})
            yield f"data: {err_payload}\n\n"
        except Exception as exc:
            err_payload = json.dumps({"error": f"Generation error: {str(exc)}"})
            yield f"data: {err_payload}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
