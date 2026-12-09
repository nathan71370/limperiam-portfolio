from sqlalchemy.orm import Session

from src.models.contact_message import ContactMessage

MIN_ELAPSED_MS = 2000
# Upper bound on stored messages, so the public form cannot grow the database
# without limit.
MAX_STORED_MESSAGES = 500


class MailboxFullError(Exception):
    """The mailbox is at capacity and holds only unread messages."""


def is_bot_submission(website_honeypot: str, elapsed_ms: int) -> bool:
    """Return True if submission looks like a bot."""
    if website_honeypot.strip():
        return True
    if elapsed_ms < MIN_ELAPSED_MS:
        return True
    return False


def save_message(
    db: Session,
    name: str,
    email: str,
    subject: str | None,
    message: str,
    ip_address: str | None,
) -> ContactMessage:
    _make_room(db)
    msg = ContactMessage(
        name=name,
        email=email,
        subject=subject,
        message=message,
        ip_address=ip_address,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


def _make_room(db: Session) -> None:
    """Keep the table under the cap by dropping the oldest messages already read.

    Unread messages are never dropped: when only those are left, refuse the new one.
    """
    excess = db.query(ContactMessage).count() - MAX_STORED_MESSAGES + 1
    if excess <= 0:
        return
    old_read = (
        db.query(ContactMessage)
        .filter(ContactMessage.is_read.is_(True))
        .order_by(ContactMessage.created_at.asc(), ContactMessage.id.asc())
        .limit(excess)
        .all()
    )
    if len(old_read) < excess:
        raise MailboxFullError
    for old in old_read:
        db.delete(old)


def list_messages(db: Session, limit: int = 50, offset: int = 0) -> list[ContactMessage]:
    return (
        db.query(ContactMessage)
        .order_by(ContactMessage.created_at.desc(), ContactMessage.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


def message_stats(db: Session) -> dict[str, int]:
    total = db.query(ContactMessage).count()
    unread = db.query(ContactMessage).filter(ContactMessage.is_read.is_(False)).count()
    return {"total": total, "unread": unread}


def get_message(db: Session, msg_id: int) -> ContactMessage | None:
    return db.query(ContactMessage).filter(ContactMessage.id == msg_id).first()


def update_message(db: Session, msg: ContactMessage, data: dict) -> ContactMessage:
    for key, value in data.items():
        setattr(msg, key, value)
    db.commit()
    db.refresh(msg)
    return msg


def delete_message(db: Session, msg: ContactMessage) -> None:
    db.delete(msg)
    db.commit()
