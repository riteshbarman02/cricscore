from collections.abc import Iterator

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app import db as dbmod
from app.models import User
from app.security import decode_token

bearer = HTTPBearer(auto_error=False)


def get_db() -> Iterator[Session]:
    with dbmod.SessionLocal() as session:
        yield session


def current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    uid = decode_token(creds.credentials) if creds else None
    user = db.get(User, uid) if uid else None
    if user is None:
        raise HTTPException(401, "Not authenticated")
    return user
