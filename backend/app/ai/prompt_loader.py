"""
Loads the three agent prompts from the project's root-level `prompts/`
folder (sibling to `backend/` and `frontend/`), so there's a single
canonical copy — readable as documentation and loaded directly by the
agents, rather than duplicated between a reference copy and a runtime copy.
"""
from functools import lru_cache
from pathlib import Path

# backend/app/ai/prompt_loader.py -> up to backend/app/ai -> app -> backend -> project root
PROJECT_ROOT = Path(__file__).resolve().parents[3]
PROMPTS_DIR = PROJECT_ROOT / "prompts"


@lru_cache
def load_prompt(name: str) -> str:
    path = PROMPTS_DIR / name
    if not path.exists():
        raise FileNotFoundError(
            f"Prompt file not found: {path}\n"
            f"Expected the root-level prompts/ folder at {PROMPTS_DIR} "
            "(sibling to backend/ and frontend/)."
        )
    return path.read_text(encoding="utf-8")
