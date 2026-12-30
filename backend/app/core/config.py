"""Configuration lue dans l'environnement, complétée par backend/.env."""
import os
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

DOSSIER = Path(__file__).resolve().parents[2]
load_dotenv(DOSSIER / ".env", encoding="utf-8-sig")  # tolère le BOM du Bloc-notes


def url_base(url: str) -> str:
    """postgresql://... désigne psycopg2 pour SQLAlchemy : on impose psycopg 3."""
    return url.replace("postgresql://", "postgresql+psycopg://", 1)


DATABASE_URL = url_base(os.getenv("DATABASE_URL", ""))
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")

ARTISPRO_API = os.getenv("ARTISPRO_API", "http://127.0.0.1:8000")
EMBED_MODEL = os.getenv("EMBED_MODEL", "bge-m3")
RAG_SEUIL = float(os.getenv("RAG_SEUIL", "0.45"))
FUSEAU = ZoneInfo(os.getenv("ARTISPRO_TZ", "Africa/Algiers"))

APP_URL = os.getenv("APP_URL", "http://localhost:5173").rstrip("/")


# Configuration SMTP
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_FROM = os.getenv("SMTP_FROM", "")
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")