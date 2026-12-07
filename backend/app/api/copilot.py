from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.database.session import get_db
from app.services.copilot_service import ask_copilot

router = APIRouter(
    prefix="/copilot",
    tags=["AI Copilot"],
)

class CopilotRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    claim_id: int | None = None

class CopilotResponse(BaseModel):
    answer: str

@router.post("/ask", response_model=CopilotResponse)
def ask_copilot_endpoint(
    req: CopilotRequest,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
):
    try:
        ans = ask_copilot(db=db, question=req.question, claim_id=req.claim_id)
        return CopilotResponse(answer=ans)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI Copilot request failed",
        )
