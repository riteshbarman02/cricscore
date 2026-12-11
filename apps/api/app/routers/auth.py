from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.deps import current_user, get_db
from app.models import Player, User
from app.security import create_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    full_name: str = Field(min_length=1, max_length=120)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


def player_dict(p: Player | None) -> dict | None:
    if p is None:
        return None
    return {"id": p.id, "name": p.name, "role": p.role, "batting_style": p.batting_style,
            "bowling_style": p.bowling_style, "city": p.city}


def user_dict(db: Session, u: User) -> dict:
    p = db.scalar(select(Player).where(Player.user_id == u.id))
    return {"id": u.id, "email": u.email, "full_name": u.full_name, "player": player_dict(p)}


@router.post("/register")
def register(body: RegisterIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "Email already registered")
    u = User(email=email, password_hash=hash_password(body.password),
             full_name=body.full_name.strip())
    db.add(u)
    db.commit()
    return {"token": create_token(u.id), "user": user_dict(db, u)}


@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.email == body.email.lower()))
    if u is None or not verify_password(body.password, u.password_hash):
        raise HTTPException(401, "Invalid email or password")
    return {"token": create_token(u.id), "user": user_dict(db, u)}


@router.get("/me")
def me(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return user_dict(db, user)
