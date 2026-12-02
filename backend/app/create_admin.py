#!/usr/bin/env python
"""Admin provisioning CLI - Creates or updates administrator accounts.

Usage: python -m app.create_admin --email EMAIL --name NAME

A secure temporary password will be generated and displayed ONCE.
Store it securely - it cannot be retrieved later.
"""

import argparse
import getpass
import sys
import uuid
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.database.session import AsyncSessionLocal as async_session_maker
from app.models.models import User, UserRole, AuditLog
from app.services.auth_service import generate_temporary_password, hash_password


async def create_admin(
    email: str,
    full_name: str,
    password: Optional[str] = None,
) -> tuple[User, Optional[str]]:
    """Create or update an admin user. Returns (user, temp_password_if_generated)."""
    async with async_session_maker() as db:
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if password is None:
            password = generate_temporary_password()
            temp_password = password
        else:
            temp_password = None

        if user is None:
            user = User(
                email=email,
                password_hash=hash_password(password),
                full_name=full_name,
                role=UserRole.administrator,
                is_active=True,
            )
            db.add(user)
            action = "created"
        else:
            if user.role != UserRole.administrator:
                user.role = UserRole.administrator
            user.password_hash = hash_password(password)
            user.is_active = True
            user.full_name = full_name
            action = "updated"

        # Add audit log entry
        audit = AuditLog(
            actor_id=user.id,
            action="admin_provisioned",
            target_type="user",
            target_id=user.id,
            metadata_json={"email": user.email, "action": action},
        )
        db.add(audit)

        await db.commit()
        await db.refresh(user)

        print(f"Admin user {action}: {user.email} (id: {user.id})")
        if temp_password:
            print(f"\nTEMPORARY PASSWORD (shown ONCE): {temp_password}")
            print("Store this securely. It cannot be retrieved again.")
            print("The admin must change it on first login.")

        return user, temp_password


def main():
    parser = argparse.ArgumentParser(
        description="Create or update an administrator account",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python -m app.create_admin --email admin@example.com --name "Admin User"
        """,
    )
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--name", required=True, help="Admin full name")

    args = parser.parse_args()

    if not args.email or "@" not in args.email:
        print("Error: Invalid email address", file=sys.stderr)
        sys.exit(1)

    if not args.name.strip():
        print("Error: Name cannot be empty", file=sys.stderr)
        sys.exit(1)

    import asyncio
    asyncio.run(create_admin(args.email, args.name.strip(), None))


if __name__ == "__main__":
    main()