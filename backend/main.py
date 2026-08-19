from typing import List

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import models
from database import Base, engine, get_db
from schemas import (
    AlertCreate,
    AlertResponse,
    AlertUpdate,
    InstrumentPackCreate,
    InstrumentPackResponse,
    InstrumentPackUpdate,
    OperatingTheatreCreate,
    OperatingTheatreResponse,
    OperatingTheatreUpdate,
    PatientCreate,
    PatientResponse,
    PatientUpdate,
)


# ============================================================
# CREATE DATABASE TABLES
# ============================================================

Base.metadata.create_all(bind=engine)


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="SurgiFlow AI API",
    description="Hospital Surgical Workflow Automation Backend",
    version="1.0.0",
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# ROOT
# ============================================================

@app.get("/")
def root():
    return {
        "message": "SurgiFlow AI Backend is running",
        "status": "online",
    }


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "SurgiFlow AI Backend",
    }


# ============================================================
# PATIENT APIs
# ============================================================

@app.get(
    "/api/patients",
    response_model=List[PatientResponse],
)
def get_patients(
    db: Session = Depends(get_db),
):
    return db.query(models.Patient).all()


@app.get(
    "/api/patients/{patient_id}",
    response_model=PatientResponse,
)
def get_patient(
    patient_id: str,
    db: Session = Depends(get_db),
):
    patient = (
        db.query(models.Patient)
        .filter(
            models.Patient.patient_id == patient_id
        )
        .first()
    )

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found",
        )

    return patient


@app.post(
    "/api/patients",
    response_model=PatientResponse,
)
def create_patient(
    patient: PatientCreate,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(models.Patient)
        .filter(
            models.Patient.patient_id == patient.patient_id
        )
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Patient ID already exists",
        )

    new_patient = models.Patient(
        **patient.model_dump()
    )

    db.add(new_patient)
    db.commit()
    db.refresh(new_patient)

    return new_patient


@app.patch(
    "/api/patients/{patient_id}",
    response_model=PatientResponse,
)
def update_patient(
    patient_id: str,
    patient_data: PatientUpdate,
    db: Session = Depends(get_db),
):
    patient = (
        db.query(models.Patient)
        .filter(
            models.Patient.patient_id == patient_id
        )
        .first()
    )

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found",
        )

    update_data = patient_data.model_dump(
        exclude_unset=True
    )

    for key, value in update_data.items():
        setattr(patient, key, value)

    db.commit()
    db.refresh(patient)

    return patient


# ============================================================
# INSTRUMENT PACK APIs
# ============================================================

@app.get(
    "/api/packs",
    response_model=List[InstrumentPackResponse],
)
def get_packs(
    db: Session = Depends(get_db),
):
    return db.query(
        models.InstrumentPack
    ).all()


@app.post(
    "/api/packs",
    response_model=InstrumentPackResponse,
)
def create_pack(
    pack: InstrumentPackCreate,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(models.InstrumentPack)
        .filter(
            models.InstrumentPack.pack_id == pack.pack_id
        )
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Pack ID already exists",
        )

    new_pack = models.InstrumentPack(
        **pack.model_dump()
    )

    db.add(new_pack)
    db.commit()
    db.refresh(new_pack)

    return new_pack


@app.patch(
    "/api/packs/{pack_id}",
    response_model=InstrumentPackResponse,
)
def update_pack(
    pack_id: str,
    pack_data: InstrumentPackUpdate,
    db: Session = Depends(get_db),
):
    pack = (
        db.query(models.InstrumentPack)
        .filter(
            models.InstrumentPack.pack_id == pack_id
        )
        .first()
    )

    if not pack:
        raise HTTPException(
            status_code=404,
            detail="Instrument pack not found",
        )

    update_data = pack_data.model_dump(
        exclude_unset=True
    )

    for key, value in update_data.items():
        setattr(pack, key, value)

    db.commit()
    db.refresh(pack)

    return pack


# ============================================================
# OPERATING THEATRE APIs
# ============================================================

@app.get(
    "/api/operating-theatres",
    response_model=List[OperatingTheatreResponse],
)
def get_operating_theatres(
    db: Session = Depends(get_db),
):
    return db.query(
        models.OperatingTheatre
    ).all()


@app.post(
    "/api/operating-theatres",
    response_model=OperatingTheatreResponse,
)
def create_operating_theatre(
    ot: OperatingTheatreCreate,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(models.OperatingTheatre)
        .filter(
            models.OperatingTheatre.ot_id == ot.ot_id
        )
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=400,
            detail="OT ID already exists",
        )

    new_ot = models.OperatingTheatre(
        **ot.model_dump()
    )

    db.add(new_ot)
    db.commit()
    db.refresh(new_ot)

    return new_ot


@app.patch(
    "/api/operating-theatres/{ot_id}",
    response_model=OperatingTheatreResponse,
)
def update_operating_theatre(
    ot_id: str,
    ot_data: OperatingTheatreUpdate,
    db: Session = Depends(get_db),
):
    ot = (
        db.query(models.OperatingTheatre)
        .filter(
            models.OperatingTheatre.ot_id == ot_id
        )
        .first()
    )

    if not ot:
        raise HTTPException(
            status_code=404,
            detail="Operating Theatre not found",
        )

    update_data = ot_data.model_dump(
        exclude_unset=True
    )

    for key, value in update_data.items():
        setattr(ot, key, value)

    db.commit()
    db.refresh(ot)

    return ot


# ============================================================
# ALERT APIs
# ============================================================

@app.get(
    "/api/alerts",
    response_model=List[AlertResponse],
)
def get_alerts(
    db: Session = Depends(get_db),
):
    return (
        db.query(models.Alert)
        .order_by(models.Alert.id.desc())
        .all()
    )


@app.post(
    "/api/alerts",
    response_model=AlertResponse,
)
def create_alert(
    alert: AlertCreate,
    db: Session = Depends(get_db),
):
    new_alert = models.Alert(
        **alert.model_dump()
    )

    db.add(new_alert)
    db.commit()
    db.refresh(new_alert)

    return new_alert


@app.patch(
    "/api/alerts/{alert_id}",
    response_model=AlertResponse,
)
def update_alert(
    alert_id: int,
    alert_data: AlertUpdate,
    db: Session = Depends(get_db),
):
    alert = (
        db.query(models.Alert)
        .filter(
            models.Alert.id == alert_id
        )
        .first()
    )

    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Alert not found",
        )

    update_data = alert_data.model_dump(
        exclude_unset=True
    )

    for key, value in update_data.items():
        setattr(alert, key, value)

    db.commit()
    db.refresh(alert)

    return alert