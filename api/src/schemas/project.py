from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProjectBase(BaseModel):
    slug: str = Field(min_length=1, max_length=120, pattern=r"^[a-z0-9-]+$")
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    content: str | None = None
    title_en: str | None = Field(default=None, max_length=200)
    description_en: str | None = None
    content_en: str | None = None
    tech_stack: list[str] = Field(default_factory=list)
    image_url: str | None = None
    repo_url: str | None = None
    live_url: str | None = None
    display_order: int = 0
    is_published: bool = False


def _http_url_or_none(value: str | None) -> str | None:
    """Accept only http(s) links (no javascript:, data:, ...). Empty means no link."""
    if value is None or not value.strip():
        return None
    value = value.strip()
    if not value.lower().startswith(("http://", "https://")):
        raise ValueError("must be an http:// or https:// URL")
    return value


def _image_url_or_none(value: str | None) -> str | None:
    """Accept a site-relative path (e.g. /uploads/x.png) or an http(s) URL."""
    if value is None or not value.strip():
        return None
    value = value.strip()
    is_local = value.startswith("/") and not value.startswith("//")
    if not is_local and not value.lower().startswith(("http://", "https://")):
        raise ValueError("must be a site-relative path or an http(s) URL")
    return value


class _UrlChecks(BaseModel):
    """Input-side validation only: stored rows are returned as they are."""

    @field_validator("repo_url", "live_url", check_fields=False)
    @classmethod
    def _check_links(cls, value: str | None) -> str | None:
        return _http_url_or_none(value)

    @field_validator("image_url", check_fields=False)
    @classmethod
    def _check_image(cls, value: str | None) -> str | None:
        return _image_url_or_none(value)


class ProjectCreate(_UrlChecks, ProjectBase):
    pass


class ProjectUpdate(_UrlChecks):
    slug: str | None = Field(default=None, min_length=1, max_length=120, pattern=r"^[a-z0-9-]+$")
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    content: str | None = None
    title_en: str | None = Field(default=None, max_length=200)
    description_en: str | None = None
    content_en: str | None = None
    tech_stack: list[str] | None = None
    image_url: str | None = None
    repo_url: str | None = None
    live_url: str | None = None
    display_order: int | None = None
    is_published: bool | None = None


class ProjectOut(ProjectBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime
