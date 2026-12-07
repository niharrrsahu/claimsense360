"""Auth must never fall back to another user, and demo accounts must work."""
import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from jose import jwt

from app.core.auth import create_access_token, get_current_user
from app.schemas.user import UserCreate
from app.services.auth_service import DEMO_PASSWORD, authenticate_user, create_user, ensure_demo_users
from app.services.copilot_service import _extract_claim_id


def _creds(token):
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


def test_demo_accounts_login(db_session):
    ensure_demo_users(db_session)
    for email in ("admin@claimsense.ai", "Adjuster@ClaimSense.ai", "customer@claimsense.ai"):
        assert authenticate_user(db_session, email, DEMO_PASSWORD) is not None
    assert authenticate_user(db_session, "admin@claimsense.ai", "wrong") is None


def test_unknown_user_token_rejected(db_session):
    ensure_demo_users(db_session)
    token = create_access_token({"sub": "ghost@example.com"})
    with pytest.raises(HTTPException) as e:
        get_current_user(_creds(token), db_session)
    assert e.value.status_code == 401


def test_wrong_secret_token_rejected(db_session):
    ensure_demo_users(db_session)
    forged = jwt.encode({"sub": "admin@claimsense.ai"}, "claimsense360_super_secret_key", algorithm="HS256")
    with pytest.raises(HTTPException):
        get_current_user(_creds(forged), db_session)


def test_valid_token_returns_that_user(db_session):
    ensure_demo_users(db_session)
    user = get_current_user(_creds(create_access_token({"sub": "customer@claimsense.ai"})), db_session)
    assert user.email == "customer@claimsense.ai"


def test_signup_normalises_email_and_requires_8_chars(db_session):
    with pytest.raises(ValueError):
        UserCreate(full_name="A", email="a@b.co", password="short")
    u = create_user(db_session, UserCreate(full_name="A", email=" New@B.Co ", password="12345678"))
    assert u.email == "new@b.co"
    assert authenticate_user(db_session, "NEW@b.co", "12345678") is not None


def test_extract_claim_id():
    assert _extract_claim_id("Explain claim #11") == 11
    assert _extract_claim_id("details of #7") == 7
    assert _extract_claim_id("hello") is None


def test_owner_account_from_env(db_session, monkeypatch):
    monkeypatch.setenv("OWNER_EMAIL", "Owner@Example.com")
    monkeypatch.setenv("OWNER_PASSWORD", "s3cret-pass")
    ensure_demo_users(db_session)
    u = authenticate_user(db_session, "owner@example.com", "s3cret-pass")
    assert u is not None and u.role == "Admin"
    monkeypatch.setenv("OWNER_PASSWORD", "new-pass-123")
    ensure_demo_users(db_session)
    assert authenticate_user(db_session, "owner@example.com", "s3cret-pass") is None
    assert authenticate_user(db_session, "owner@example.com", "new-pass-123") is not None
