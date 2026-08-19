from typing import Optional
from datetime import datetime

from pydantic import BaseModel


# ============================================================
# PATIENT SCHEMAS
# ============================================================

class PatientBase(BaseModel):
    patient_id: str
    name: str
    age: int
    gender: Optional[str] = None

    patient_type: str = "Outpatient Visit"
    department: str = "General Medicine"
    care_pathway: str = "General Consultation"

    documents: bool = False
    consent: bool = False
    tests: bool = False

    current_stage: Optional[str] = None
    status: Optional[str] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None

    patient_type: Optional[str] = None
    department: Optional[str] = None
    care_pathway: Optional[str] = None

    documents: Optional[bool] = None
    consent: Optional[bool] = None
    tests: Optional[bool] = None

    current_stage: Optional[str] = None
    status: Optional[str] = None


class PatientResponse(PatientBase):
    id: int

    class Config:
        from_attributes = True


# ============================================================
# INSTRUMENT PACK SCHEMAS
# ============================================================

class InstrumentPackBase(BaseModel):
    pack_id: str
    instrument_set: str

    patient_id: Optional[str] = None

    care_pathway: str = "Planned Surgery"
    surgery_reason: Optional[str] = None

    location: str = "CSSD Storage"
    status: str = "Ready"


class InstrumentPackCreate(InstrumentPackBase):
    pass


class InstrumentPackUpdate(BaseModel):
    status: Optional[str] = None
    location: Optional[str] = None


class InstrumentPackResponse(InstrumentPackBase):
    id: int

    class Config:
        from_attributes = True


# ============================================================
# OPERATING THEATRE SCHEMAS
# ============================================================

class OperatingTheatreBase(BaseModel):
    ot_id: str
    name: str

    location: Optional[str] = None
    status: str = "Available"

    current_surgery: Optional[str] = None
    next_surgery: Optional[str] = None


class OperatingTheatreCreate(OperatingTheatreBase):
    pass


class OperatingTheatreUpdate(BaseModel):
    status: Optional[str] = None
    current_surgery: Optional[str] = None
    next_surgery: Optional[str] = None


class OperatingTheatreResponse(OperatingTheatreBase):
    id: int

    class Config:
        from_attributes = True


# ============================================================
# ALERT SCHEMAS
# ============================================================

class AlertBase(BaseModel):
    title: str
    message: str

    severity: str = "info"
    department: str = "Patient Management"
    source: str = "Automated"


class AlertCreate(AlertBase):
    pass


class AlertUpdate(BaseModel):
    resolved: Optional[bool] = None


class AlertResponse(AlertBase):
    id: int
    resolved: bool

    # FIX:
    # Database returns a Python datetime object.
    # Therefore, use datetime instead of str.
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True