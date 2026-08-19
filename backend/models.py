from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


# ============================================================
# PATIENT TABLE
# ============================================================

class Patient(Base):
    __tablename__ = "patients"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    patient_id: Mapped[str] = mapped_column(
        String(20),
        unique=True,
        index=True
    )

    name: Mapped[str] = mapped_column(String(100))

    age: Mapped[int] = mapped_column(Integer)

    gender: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True
    )

    patient_type: Mapped[str] = mapped_column(
        String(100),
        default="Outpatient Visit"
    )

    department: Mapped[str] = mapped_column(
        String(100),
        default="General Medicine"
    )

    care_pathway: Mapped[str] = mapped_column(
        String(100),
        default="General Consultation"
    )

    documents: Mapped[bool] = mapped_column(
        Boolean,
        default=False
    )

    consent: Mapped[bool] = mapped_column(
        Boolean,
        default=False
    )

    tests: Mapped[bool] = mapped_column(
        Boolean,
        default=False
    )

    current_stage: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    status: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True
    )


# ============================================================
# INSTRUMENT PACK TABLE
# ============================================================

class InstrumentPack(Base):
    __tablename__ = "instrument_packs"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    pack_id: Mapped[str] = mapped_column(
        String(30),
        unique=True,
        index=True
    )

    instrument_set: Mapped[str] = mapped_column(
        String(100)
    )

    patient_id: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True
    )

    care_pathway: Mapped[str] = mapped_column(
        String(100),
        default="Planned Surgery"
    )

    surgery_reason: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    location: Mapped[str] = mapped_column(
        String(100),
        default="CSSD Storage"
    )

    status: Mapped[str] = mapped_column(
        String(50),
        default="Ready"
    )


# ============================================================
# OPERATING THEATRE TABLE
# ============================================================

class OperatingTheatre(Base):
    __tablename__ = "operating_theatres"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    ot_id: Mapped[str] = mapped_column(
        String(20),
        unique=True,
        index=True
    )

    name: Mapped[str] = mapped_column(
        String(100)
    )

    location: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(50),
        default="Available"
    )

    current_surgery: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    next_surgery: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )


# ============================================================
# ALERT TABLE
# ============================================================

class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    title: Mapped[str] = mapped_column(
        String(150)
    )

    message: Mapped[str] = mapped_column(
        String(500)
    )

    severity: Mapped[str] = mapped_column(
        String(30),
        default="info"
    )

    department: Mapped[str] = mapped_column(
        String(100),
        default="Patient Management"
    )

    source: Mapped[str] = mapped_column(
        String(50),
        default="Automated"
    )

    resolved: Mapped[bool] = mapped_column(
        Boolean,
        default=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow
    )