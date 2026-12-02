from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


# --- Auth / User schemas ---

class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    password_confirm: str = Field(..., min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class TokenRefresh(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: "UserOut"


class UserOut(BaseModel):
    id: UUID
    email: str
    full_name: Optional[str] = None
    role: str
    is_active: bool
    must_change_password: bool
    created_at: datetime
    last_login_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)


class PasswordChange(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)
    new_password_confirm: str = Field(..., min_length=8, max_length=128)


class AdminUserUpdate(BaseModel):
    is_active: Optional[bool] = None


class AdminPasswordResetResponse(BaseModel):
    temporary_password: str
    message: str


# --- Consent schemas ---

class ConsentAccept(BaseModel):
    version: str


class ConsentOut(BaseModel):
    version: str
    accepted_at: datetime

    model_config = {"from_attributes": True}


# --- Scenario schemas ---

class ScenarioCreate(BaseModel):
    game_id: str
    version: str
    name: str = Field(..., min_length=1, max_length=255)
    definition_json: dict
    scoring_rules_json: dict


class ScenarioUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    definition_json: Optional[dict] = None
    scoring_rules_json: Optional[dict] = None
    is_active: Optional[bool] = None


class ScenarioOut(BaseModel):
    id: UUID
    game_id: str
    version: str
    name: str
    definition_json: dict
    scoring_rules_json: dict
    created_by: UUID
    created_at: datetime
    is_active: bool

    model_config = {"from_attributes": True}


# --- Assignment schemas ---

class AssignmentCreate(BaseModel):
    participant_id: UUID
    scenario_id: UUID
    due_at: Optional[datetime] = None


class AssignmentUpdate(BaseModel):
    due_at: Optional[datetime] = None
    status: Optional[str] = None


class AssignmentOut(BaseModel):
    id: UUID
    participant_id: UUID
    scenario_id: UUID
    assigned_by: UUID
    assigned_at: datetime
    due_at: Optional[datetime] = None
    status: str

    model_config = {"from_attributes": True}


# --- Pagination ---

class PaginatedResponse(BaseModel):
    data: list
    page: int
    page_size: int
    total: int