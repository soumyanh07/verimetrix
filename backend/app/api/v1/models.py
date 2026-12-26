
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AIModel, Project
from app.schemas import (
    AIModelCreate,
    AIModelUpdate,
    AIModelResponse,
)


router = APIRouter(
    prefix="/api/v1/models",
    tags=["AI Models"],
)


# CREATE AI MODEL
@router.post(
    "/",
    response_model=AIModelResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_model(
    payload: AIModelCreate,
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(
        Project.id == payload.project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    ai_model = AIModel(
        project_id=payload.project_id,
        name=payload.name,
        provider=payload.provider,
        model_identifier=payload.model_identifier,
        configuration=payload.configuration,
    )

    db.add(ai_model)
    db.commit()
    db.refresh(ai_model)

    return ai_model


# GET ALL AI MODELS
@router.get(
    "/",
    response_model=list[AIModelResponse],
)
def get_models(
    db: Session = Depends(get_db),
):
    return (
        db.query(AIModel)
        .order_by(AIModel.created_at.desc())
        .all()
    )


# GET AI MODEL BY ID
@router.get(
    "/{model_id}",
    response_model=AIModelResponse,
)
def get_model(
    model_id: UUID,
    db: Session = Depends(get_db),
):
    ai_model = db.query(AIModel).filter(
        AIModel.id == model_id
    ).first()

    if not ai_model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI model not found",
        )

    return ai_model


# UPDATE AI MODEL
@router.put(
    "/{model_id}",
    response_model=AIModelResponse,
)
def update_model(
    model_id: UUID,
    payload: AIModelUpdate,
    db: Session = Depends(get_db),
):
    ai_model = db.query(AIModel).filter(
        AIModel.id == model_id
    ).first()

    if not ai_model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI model not found",
        )

    updates = payload.model_dump(exclude_unset=True)

    if "project_id" in updates:
        if updates["project_id"] is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project ID cannot be null",
            )

        project = db.query(Project).filter(
            Project.id == updates["project_id"]
        ).first()

        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found",
            )

    for field, value in updates.items():
        setattr(ai_model, field, value)

    db.commit()
    db.refresh(ai_model)

    return ai_model


# DELETE AI MODEL
@router.delete(
    "/{model_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_model(
    model_id: UUID,
    db: Session = Depends(get_db),
):
    ai_model = db.query(AIModel).filter(
        AIModel.id == model_id
    ).first()

    if not ai_model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI model not found",
        )

    db.delete(ai_model)
    db.commit()

    return None
