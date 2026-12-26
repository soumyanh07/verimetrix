
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Experiment, Project
from app.schemas import (
    ExperimentCreate,
    ExperimentUpdate,
    ExperimentResponse,
)

router = APIRouter(
    prefix="/api/v1/experiments",
    tags=["Experiments"],
)


@router.post(
    "/",
    response_model=ExperimentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_experiment(
    payload: ExperimentCreate,
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(
        Project.id == payload.project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found",
        )

    experiment = Experiment(
        project_id=payload.project_id,
        name=payload.name,
        description=payload.description,
        configuration=payload.configuration,
        status="created",
    )

    db.add(experiment)
    db.commit()
    db.refresh(experiment)

    return experiment


@router.get("/", response_model=list[ExperimentResponse])
def get_experiments(db: Session = Depends(get_db)):
    return db.query(Experiment).order_by(
        Experiment.created_at.desc()
    ).all()


@router.get("/{experiment_id}", response_model=ExperimentResponse)
def get_experiment(
    experiment_id: UUID,
    db: Session = Depends(get_db),
):
    experiment = db.query(Experiment).filter(
        Experiment.id == experiment_id
    ).first()

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found",
        )

    return experiment


@router.put("/{experiment_id}", response_model=ExperimentResponse)
def update_experiment(
    experiment_id: UUID,
    payload: ExperimentUpdate,
    db: Session = Depends(get_db),
):
    experiment = db.query(Experiment).filter(
        Experiment.id == experiment_id
    ).first()

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found",
        )

    updates = payload.model_dump(exclude_unset=True)

    for field, value in updates.items():
        setattr(experiment, field, value)

    db.commit()
    db.refresh(experiment)

    return experiment


@router.delete(
    "/{experiment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_experiment(
    experiment_id: UUID,
    db: Session = Depends(get_db),
):
    experiment = db.query(Experiment).filter(
        Experiment.id == experiment_id
    ).first()

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found",
        )

    db.delete(experiment)
    db.commit()

    return None
