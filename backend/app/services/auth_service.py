import logging

from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

from app.core.security import (
    hash_password,
    verify_password,
)
from app.models.user import User
from app.schemas.user import UserCreate


DEMO_PASSWORD = "password123"
DEMO_ACCOUNTS = {
    "admin@claimsense.ai": ("Nihar Sahu", "Admin"),
    "adjuster@claimsense.ai": ("Claims Adjuster", "Adjuster"),
    "customer@claimsense.ai": ("Demo Customer", "Policyholder"),
}


def _norm(email: str) -> str:
    return (email or "").strip().lower()


def ensure_demo_users(db: Session) -> None:
    """Create the public demo accounts if they are missing, plus the owner's own account from
    OWNER_EMAIL / OWNER_PASSWORD (set in the host's environment, never in code). The owner account
    is re-created on every start, so it survives redeploys on hosts with a temporary disk."""
    import os
    for email, (name, role) in DEMO_ACCOUNTS.items():
        if not db.query(User).filter(User.email == email).first():
            db.add(User(full_name=name, email=email, password=hash_password(DEMO_PASSWORD), role=role))
    owner, pw = _norm(os.getenv("OWNER_EMAIL", "")), os.getenv("OWNER_PASSWORD", "")
    if owner and "@" in owner and len(pw) >= 8:
        u = db.query(User).filter(User.email == owner).first()
        if not u:
            db.add(User(full_name=os.getenv("OWNER_NAME", "Nihar Sahu"), email=owner,
                        password=hash_password(pw), role="Admin"))
        elif not verify_password(pw, u.password):
            u.password = hash_password(pw)          # password changed in the environment
    try:
        db.commit()
    except Exception:
        logger.warning("Demo user seeding raced with another worker", exc_info=True)
        db.rollback()


def create_user(db: Session, user: UserCreate):
    email = _norm(user.email)
    if db.query(User).filter(User.email == email).first():
        return None

    new_user = User(
        full_name=user.full_name.strip() or "Claims Adjuster",
        email=email,
        password=hash_password(user.password),
        role="Adjuster",
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


def authenticate_user(db: Session, email: str, password: str):
    email = _norm(email)
    user = db.query(User).filter(User.email == email).first()

    if not user and email in DEMO_ACCOUNTS:
        ensure_demo_users(db)
        user = db.query(User).filter(User.email == email).first()

    if not user:
        return None

    # Demo accounts always accept the published demo password (hash may be from an old build).
    if email in DEMO_ACCOUNTS and password == DEMO_PASSWORD and not verify_password(password, user.password):
        user.password = hash_password(DEMO_PASSWORD)
        db.commit()
        db.refresh(user)
        return user

    if not verify_password(password, user.password):
        return None
    return user
