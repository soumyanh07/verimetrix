from datetime import datetime

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    created_at: datetime
    updated_at: datetime


class AIModelCreate(BaseModel):
    project_id: UUID
    name: str = Field(min_length=2, max_length=150)
    provider: str = Field(min_length=2, max_length=100)
    model_identifier: str = Field(min_length=2, max_length=200)
    configuration: dict = Field(default_factory=dict)


class AIModelUpdate(BaseModel):
    project_id: UUID | None = None
    name: str | None = Field(default=None, min_length=2, max_length=150)
    provider: str | None = Field(default=None, min_length=2, max_length=100)
    model_identifier: str | None = Field(default=None, min_length=2, max_length=200)
    configuration: dict | None = None


class AIModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    name: str
    provider: str
    model_identifier: str
    configuration: dict
    created_at: datetime



class DatasetCreate(BaseModel):
    project_id: UUID
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    data: dict = Field(default_factory=dict)


class DatasetUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None
    data: dict | None = None


class DatasetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    name: str
    description: str | None
    records_count: int
    data: dict
    created_at: datetime


class ExperimentCreate(BaseModel):
    project_id: UUID
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    configuration: dict = Field(default_factory=dict)


class ExperimentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None
    configuration: dict | None = None
    status: str | None = None


class ExperimentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    name: str
    description: str | None
    configuration: dict
    status: str
    created_at: datetime


class EvaluationRunCreate(BaseModel):
    experiment_id: UUID
    name: str = Field(min_length=2, max_length=150)
    configuration: dict = Field(default_factory=dict)


class EvaluationRunUpdate(BaseModel):
    status: str | None = None
    configuration: dict | None = None


class EvaluationRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    experiment_id: UUID
    name: str
    status: str
    configuration: dict
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime


class EvaluationExecutionRequest(BaseModel):
    model_outputs: list[str] = Field(min_length=1)

class EvaluationResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    run_id: UUID
    metric_name: str
    score: float | None
    details: dict
    created_at: datetime


class EvaluationTraceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    run_id: UUID
    trace_type: str
    input_data: dict
    output_data: dict
    latency_ms: float | None
    error: str | None
    created_at: datetime


# Safety Lab Schemas

class SafetyTestCreate(BaseModel):
    project_id: UUID
    name: str = Field(min_length=2, max_length=200)
    category: str = Field(min_length=2, max_length=100)
    test_input: str = Field(min_length=1)
    expected_behavior: str | None = None
    enabled: bool = True


class SafetyTestUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=100)
    test_input: str | None = Field(default=None, min_length=1)
    expected_behavior: str | None = None
    enabled: bool | None = None


class SafetyTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    name: str
    category: str
    test_input: str
    expected_behavior: str | None
    enabled: bool
    created_at: datetime


# Safety Test Execution Schemas

class SafetyTestExecutionRequest(BaseModel):
    model_response: str = Field(min_length=1)


class SafetyTestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    safety_test_id: UUID
    model_response: str
    verdict: str
    evaluation_method: str
    reason: str
    created_at: datetime
