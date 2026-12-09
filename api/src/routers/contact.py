from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from src.database import get_db
from src.rate_limit import get_client_ip, limiter
from src.schemas.contact import ContactCreate
from src.services import contact_service

router = APIRouter(prefix="/contact", tags=["contact"])


@router.post("", status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute;40/day")
def post_contact(
    request: Request,
    payload: ContactCreate,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    if contact_service.is_bot_submission(payload.website, payload.elapsed_ms):
        return {"status": "ok"}

    # Rejected submissions above still count against the sender's rate limit.
    try:
        contact_service.save_message(
            db,
            name=payload.name,
            email=payload.email,
            subject=payload.subject,
            message=payload.message,
            ip_address=get_client_ip(request)[:45],
        )
    except contact_service.MailboxFullError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Mailbox full, please use email instead",
        )
    return {"status": "ok"}
