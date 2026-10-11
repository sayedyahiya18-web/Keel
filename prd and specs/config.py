import os
from typing import Dict, Any

class AppConfig:
    """
    Centralized configuration for KEEL PRD & Specs Copilot.
    Prioritizes local Qwen 4B model inference via Ollama.
    """
    # Local Inference Settings
    OLLAMA_BASE_URL: str = os.environ.get("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    LOCAL_MODEL_NAME: str = os.environ.get("LOCAL_MODEL_NAME", "qwen3:4b")
    LOCAL_MODEL_TIMEOUT: float = float(os.environ.get("LOCAL_MODEL_TIMEOUT", "45.0"))
    LOCAL_MODEL_TEMPERATURE: float = float(os.environ.get("LOCAL_MODEL_TEMPERATURE", "0.15"))
    PORT: int = int(os.environ.get("PORT", "2000"))
    
    # Cloud API Keys (strictly opt-in; never send files without explicit user configuration)
    GROQ_API_KEY: str = os.environ.get("GROQ_API_KEY", "")
    GEMINI_API_KEY: str = os.environ.get("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.environ.get("OPENAI_API_KEY", "")

    # Application Paths
    WORKSPACE_DIR: str = os.path.dirname(os.path.abspath(__file__))
    SAMPLE_DATA_DIR: str = os.path.join(WORKSPACE_DIR, "sample_data")
    STATIC_DIR: str = os.path.join(WORKSPACE_DIR, "static")

    # Parsing & Chunking Limits
    MAX_FILE_SIZE_MB: int = int(os.environ.get("MAX_FILE_SIZE_MB", "50"))
    MAX_TABLE_ROWS_PREVIEW: int = 50
    MAX_TEXT_SNIPPET_CHARS: int = 4000

    @classmethod
    def get_summary(cls) -> Dict[str, Any]:
        return {
            "ollama_base_url": cls.OLLAMA_BASE_URL,
            "local_model": cls.LOCAL_MODEL_NAME,
            "timeout_seconds": cls.LOCAL_MODEL_TIMEOUT,
            "temperature": cls.LOCAL_MODEL_TEMPERATURE,
            "has_gemini": bool(cls.GEMINI_API_KEY),
            "has_openai": bool(cls.OPENAI_API_KEY),
            "has_groq": bool(cls.GROQ_API_KEY)
        }
