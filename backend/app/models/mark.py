from datetime import datetime, timezone

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Mark(Base):
    __tablename__ = "marks"

    __table_args__ = (
        UniqueConstraint(
            "enrollment_id",
            "assessment_id",
            name="uq_enrollment_assessment",
        ),
        CheckConstraint(
            "obtained_marks >= 0",
            name="check_obtained_marks_non_negative",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    enrollment_id: Mapped[int] = mapped_column(
        ForeignKey("enrollments.id"),
        nullable=False,
        index=True,
    )

    assessment_id: Mapped[int] = mapped_column(
        ForeignKey("assessments.id"),
        nullable=False,
        index=True,
    )

    obtained_marks: Mapped[float] = mapped_column(
        Numeric(7, 2),
        nullable=False,
    )

    remarks: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    entered_by: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
    )

    updated_by: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    enrollment = relationship("Enrollment")
    assessment = relationship("Assessment")

    entered_by_user = relationship(
        "User",
        foreign_keys=[entered_by],
    )

    updated_by_user = relationship(
        "User",
        foreign_keys=[updated_by],
    )