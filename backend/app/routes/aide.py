from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

import app.chat.llm as llm
import app.rag.moteur as moteur

router = APIRouter()


class Echange(BaseModel):
    question: str = Field(max_length=500)
    reponse: str = Field(max_length=2000)


class Question(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    historique: list[Echange] = Field(default_factory=list, max_length=3)


@router.post("/aide")
async def aide(q: Question):
    try:
        return await moteur.repondre(q.question.strip(), [e.model_dump() for e in q.historique])
    except llm.ErreurLLM as e:
        raise HTTPException(503, str(e))