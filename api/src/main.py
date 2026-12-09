import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from src.config import get_settings
from src.rate_limit import limiter
from src.routers import (
    admin_experiences,
    admin_messages,
    admin_projects,
    admin_skills,
    auth,
    contact,
    experiences,
    projects,
    skills,
)

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    openapi_url=f"{settings.api_v1_prefix}/openapi.json",
    docs_url="/docs",
)

app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request, exc):
    return JSONResponse(
        status_code=429,
        content={"detail": f"Rate limit exceeded: {exc.detail}"},
    )


@app.middleware("http")
async def security_headers(request, call_next):
    """Headers for responses the frontend proxies as they are (e.g. /uploads)."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    if request.url.path.startswith("/uploads/"):
        # Uploaded files are only ever displayed as images: never let one run as a document.
        response.headers.setdefault("Content-Security-Policy", "default-src 'none'; sandbox")
    return response


if settings.debug:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(projects.router, prefix=settings.api_v1_prefix)
app.include_router(experiences.router, prefix=settings.api_v1_prefix)
app.include_router(skills.router, prefix=settings.api_v1_prefix)
app.include_router(contact.router, prefix=settings.api_v1_prefix)
app.include_router(auth.router, prefix=settings.api_v1_prefix)
app.include_router(admin_projects.router, prefix=settings.api_v1_prefix)
app.include_router(admin_experiences.router, prefix=settings.api_v1_prefix)
app.include_router(admin_skills.router, prefix=settings.api_v1_prefix)
app.include_router(admin_messages.router, prefix=settings.api_v1_prefix)

os.makedirs(settings.upload_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")


@app.get(f"{settings.api_v1_prefix}/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}
