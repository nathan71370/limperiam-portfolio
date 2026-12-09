from functools import lru_cache

from pydantic import EmailStr
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_JWT_SECRET = "change-me-in-production-min-32-chars-long"
# Placeholder values published in this repository: never acceptable outside debug.
PLACEHOLDER_SECRETS = frozenset(
    {
        DEFAULT_JWT_SECRET,
        "dev-secret-change-me-min-32-chars",
        "change-me-to-a-long-random-string-min-32-chars",
        "replace-me-with-32-random-bytes",
    }
)
PLACEHOLDER_PASSWORDS = frozenset(
    {"", "change-me-on-first-boot", "changeme", "use-a-long-password-here"}
)
MIN_JWT_SECRET_LENGTH = 32


class WeakSecretError(RuntimeError):
    pass


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    app_name: str = "Limperiam API"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"

    # Database
    database_url: str = "sqlite:///./data/sqlite.db"

    # Auth
    jwt_secret: str = DEFAULT_JWT_SECRET
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24  # 24h

    # Admin seed
    admin_email: EmailStr = "admin@example.com"
    admin_password: str = "change-me-on-first-boot"

    # CORS (dev only)
    cors_origins: list[str] = ["http://localhost:3000"]

    # Cal.com
    calcom_webhook_secret: str = ""

    # SMTP
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    notification_email: EmailStr = "admin@example.com"

    # Upload
    upload_dir: str = "./data/uploads"
    upload_max_size_mb: int = 2

    def ensure_safe(self) -> None:
        """Refuse to run outside debug with a placeholder or short JWT secret.

        Raises a plain error on purpose: it never echoes the configured values.
        """
        if self.debug:
            return
        if self.jwt_secret in PLACEHOLDER_SECRETS or len(self.jwt_secret) < MIN_JWT_SECRET_LENGTH:
            raise WeakSecretError(
                "JWT_SECRET must be a random value of at least "
                f"{MIN_JWT_SECRET_LENGTH} characters when DEBUG is false "
                "(generate one with: openssl rand -hex 32)"
            )


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_safe()
    return settings
