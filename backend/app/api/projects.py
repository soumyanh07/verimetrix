
import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Project
from app.schemas import ProjectCreate, ProjectUpdate, ProjectResponse
from app.redis_client import redis_client


# --------------------------------------------------
# ROUTER CONFIGURATION
# --------------------------------------------------

router = APIRouter(
    prefix="/api/v1/projects",
    tags=["Projects"],
)


# --------------------------------------------------
# REDIS CACHE CONFIGURATION
# --------------------------------------------------

CACHE_TTL = 60

PROJECT_LIST_CACHE_KEY = "verimetrix:projects:all"


# --------------------------------------------------
# CACHE HELPER FUNCTIONS
# --------------------------------------------------

async def get_cached_data(cache_key: str):
    """
    Retrieve data from Redis.
    Return None if cache is unavailable or empty.
    """
    if redis_client is None:
        return None

    try:
        cached_data = await redis_client.get(cache_key)

        if cached_data is not None:
            return json.loads(cached_data)

    except Exception:
        # Continue using PostgreSQL if Redis is unavailable.
        return None

    return None


async def set_cached_data(cache_key: str, data):
    """
    Store JSON-serializable data in Redis.
    """
    if redis_client is None:
        return

    try:
        await redis_client.set(
            cache_key,
            json.dumps(data),
            ex=CACHE_TTL,
        )

    except Exception:
        # Cache failures must not break API operations.
        pass


async def invalidate_project_cache(project_id: UUID | None = None):
    """
    Invalidate project list and individual project caches.
    """
    if redis_client is None:
        return

    try:
        keys = [PROJECT_LIST_CACHE_KEY]

        if project_id is not None:
            keys.append(
                f"verimetrix:projects:{project_id}"
            )

        await redis_client.delete(*keys)

    except Exception:
        # PostgreSQL remains the source of truth.
        pass


# --------------------------------------------------
# CREATE PROJECT
# --------------------------------------------------

@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
):
    project = Project(
        name=payload.name,
        description=payload.description,
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    await invalidate_project_cache()

    return project


# --------------------------------------------------
# GET ALL PROJECTS
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[ProjectResponse],
)
async def get_projects(
    db: Session = Depends(get_db),
):
    cached_projects = await get_cached_data(
        PROJECT_LIST_CACHE_KEY
    )

    if cached_projects is not None:
        return cached_projects

    projects = (
        db.query(Project)
        .order_by(Project.created_at.desc())
        .all()
    )

    response_data = [
        ProjectResponse.model_validate(project).model_dump(
            mode="json"
        )
        for project in projects
    ]

    await set_cached_data(
        PROJECT_LIST_CACHE_KEY,
        response_data,
    )

    return response_data


# --------------------------------------------------
# GET INDIVIDUAL PROJECT
# --------------------------------------------------

@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
)
async def get_project(
    project_id: UUID,
    db: Session = Depends(get_db),
):
    cache_key = f"verimetrix:projects:{project_id}"

    cached_project = await get_cached_data(cache_key)

    if cached_project is not None:
        return cached_project

    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    response_data = ProjectResponse.model_validate(
        project
    ).model_dump(mode="json")

    await set_cached_data(
        cache_key,
        response_data,
    )

    return response_data


# --------------------------------------------------
# UPDATE PROJECT
# --------------------------------------------------

@router.put(
    "/{project_id}",
    response_model=ProjectResponse,
)
async def update_project(
    project_id: UUID,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    updates = payload.model_dump(exclude_unset=True)

    for field, value in updates.items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)

    await invalidate_project_cache(project_id)

    return project


# --------------------------------------------------
# DELETE PROJECT
# --------------------------------------------------

@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_project(
    project_id: UUID,
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    db.delete(project)
    db.commit()

    await invalidate_project_cache(project_id)

    return None
