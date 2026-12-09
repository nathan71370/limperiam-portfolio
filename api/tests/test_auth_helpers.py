from src.auth import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_password_different_each_time() -> None:
    h1 = hash_password("mypass")
    h2 = hash_password("mypass")
    assert h1 != h2  # bcrypt uses salt


def test_verify_password_correct() -> None:
    h = hash_password("mypass")
    assert verify_password("mypass", h) is True


def test_verify_password_wrong() -> None:
    h = hash_password("mypass")
    assert verify_password("wrong", h) is False


def test_jwt_round_trip() -> None:
    token = create_access_token({"sub": "1", "email": "a@b.com"})
    payload = decode_access_token(token)
    assert payload["sub"] == "1"
    assert payload["email"] == "a@b.com"


def test_jwt_invalid_returns_none() -> None:
    assert decode_access_token("not.a.token") is None


def test_verify_password_accepts_hash_made_by_passlib() -> None:
    # Hash produced by passlib's bcrypt scheme (the previous implementation)
    legacy = "$2b$04$cVWp4XaNU8a4v1uMRum2SO026BWLIoQMD/TXg5uZV.0P.uO8m3YEm"
    assert verify_password("Kk4DQuMMfZL9o", legacy) is True
    assert verify_password("wrong", legacy) is False


def test_verify_password_with_garbage_hash_returns_false() -> None:
    assert verify_password("mypass", "not-a-hash") is False


def test_password_longer_than_72_bytes_is_supported() -> None:
    long_password = "x" * 100
    assert verify_password(long_password, hash_password(long_password)) is True


def _hand_signed_hs256(payload: dict) -> str:
    """Build a token without the JWT library, as any HS256 issuer would."""
    import base64
    import hashlib
    import hmac
    import json

    from src.config import get_settings

    def b64(raw: bytes) -> str:
        return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()

    head = b64(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
    body = b64(json.dumps(payload).encode())
    secret = get_settings().jwt_secret.encode()
    sig = hmac.new(secret, f"{head}.{body}".encode(), hashlib.sha256).digest()
    return f"{head}.{body}.{b64(sig)}"


def test_decode_accepts_token_issued_before_the_library_change() -> None:
    import time

    token = _hand_signed_hs256({"sub": "1", "email": "a@b.com", "exp": int(time.time()) + 60})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "1"


def test_decode_rejects_expired_token() -> None:
    import time

    token = _hand_signed_hs256({"sub": "1", "exp": int(time.time()) - 60})
    assert decode_access_token(token) is None


def test_decode_rejects_unsigned_token() -> None:
    import base64
    import json

    def b64(raw: bytes) -> str:
        return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()

    head = b64(json.dumps({"alg": "none", "typ": "JWT"}).encode())
    body = b64(json.dumps({"sub": "1", "exp": 9999999999}).encode())
    assert decode_access_token(f"{head}.{body}.") is None
