"""initial schema

Revision ID: 0001
"""
from alembic import op
from app import models  # noqa: F401
from app.db import Base

revision = "0001"
down_revision = None


def upgrade() -> None:
    # Initial snapshot taken from the models. Later changes: `alembic revision --autogenerate`.
    Base.metadata.create_all(bind=op.get_bind())


def downgrade() -> None:
    Base.metadata.drop_all(bind=op.get_bind())
