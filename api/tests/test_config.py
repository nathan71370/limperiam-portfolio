import pytest

from src.config import DEFAULT_JWT_SECRET, Settings, WeakSecretError, get_settings

GOOD_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef"


def _settings(**values) -> Settings:
    return Settings(_env_file=None, **values)


def test_default_jwt_secret_is_refused_outside_debug() -> None:
    with pytest.raises(WeakSecretError):
        _settings(debug=False, jwt_secret=DEFAULT_JWT_SECRET).ensure_safe()


def test_published_placeholder_secret_is_refused_outside_debug() -> None:
    with pytest.raises(WeakSecretError):
        _settings(debug=False, jwt_secret="dev-secret-change-me-min-32-chars").ensure_safe()


def test_short_or_empty_jwt_secret_is_refused_outside_debug() -> None:
    with pytest.raises(WeakSecretError):
        _settings(debug=False, jwt_secret="too-short").ensure_safe()
    with pytest.raises(WeakSecretError):
        _settings(debug=False, jwt_secret="").ensure_safe()


def test_error_does_not_reveal_the_configured_secret() -> None:
    with pytest.raises(WeakSecretError) as excinfo:
        _settings(debug=False, jwt_secret="weak-but-private").ensure_safe()
    assert "weak-but-private" not in str(excinfo.value)


def test_strong_jwt_secret_is_accepted() -> None:
    _settings(debug=False, jwt_secret=GOOD_SECRET).ensure_safe()


def test_default_jwt_secret_is_allowed_in_debug() -> None:
    _settings(debug=True, jwt_secret=DEFAULT_JWT_SECRET).ensure_safe()


def test_get_settings_applies_the_check(monkeypatch) -> None:
    monkeypatch.setenv("JWT_SECRET", "too-short")
    monkeypatch.setenv("DEBUG", "false")
    get_settings.cache_clear()
    with pytest.raises(WeakSecretError):
        get_settings()
    get_settings.cache_clear()
