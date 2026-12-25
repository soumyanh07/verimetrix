
"""add name and configuration to evaluation runs

Revision ID: 7f971d3bf580
Revises: 2d02497bb804
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "7f971d3bf580"
down_revision: Union[str, Sequence[str], None] = "2d02497bb804"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "evaluation_runs",
        sa.Column(
            "name",
            sa.String(length=150),
            nullable=False,
            server_default="Evaluation Run",
        ),
    )

    op.add_column(
        "evaluation_runs",
        sa.Column(
            "configuration",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )

    op.alter_column(
        "evaluation_runs",
        "name",
        server_default=None,
    )

    op.alter_column(
        "evaluation_runs",
        "configuration",
        server_default=None,
    )


def downgrade() -> None:
    op.drop_column("evaluation_runs", "configuration")
    op.drop_column("evaluation_runs", "name")
