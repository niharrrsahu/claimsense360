import os
import sys

# Ensure root directory is on PYTHONPATH when executed as script
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from app.database.init_db import init_db
from app.database.session import SessionLocal
from app.services.auth_service import ensure_demo_users


def seed_demo_user():
    """Create the public demo accounts (admin / adjuster / customer, password123)."""
    init_db()
    db = SessionLocal()
    try:
        ensure_demo_users(db)
        print("Demo accounts ready: admin@ / adjuster@ / customer@claimsense.ai")
    finally:
        db.close()

if __name__ == "__main__":
    seed_demo_user()
