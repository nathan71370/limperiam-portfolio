import ipaddress

from limits import parse
from limits.storage import MemoryStorage
from limits.strategies import MovingWindowRateLimiter
from slowapi import Limiter
from slowapi.util import get_remote_address
from starlette.requests import Request

# Header set by the web frontend (the only client of this API) with the address
# of the visitor. The API is not published outside the internal Docker network,
# so the header cannot be forged by an outside client.
CLIENT_IP_HEADER = "x-client-ip"


def get_client_ip(request: Request) -> str:
    """Return the visitor address forwarded by the frontend, else the socket peer."""
    forwarded = request.headers.get(CLIENT_IP_HEADER, "").strip()
    if forwarded:
        try:
            return str(ipaddress.ip_address(forwarded))
        except ValueError:
            pass
    return get_remote_address(request)


limiter = Limiter(key_func=get_client_ip)

# Failed logins per account, whatever the source address. Slows down a password
# guessing run spread over many addresses.
LOGIN_FAILURES_PER_EMAIL = parse("10/15minutes")
_login_storage = MemoryStorage()
_login_failures = MovingWindowRateLimiter(_login_storage)


def _email_key(email: str) -> str:
    return email.strip().lower()


def login_blocked(email: str) -> bool:
    return not _login_failures.test(LOGIN_FAILURES_PER_EMAIL, "login", _email_key(email))


def record_login_failure(email: str) -> None:
    _login_failures.hit(LOGIN_FAILURES_PER_EMAIL, "login", _email_key(email))


def clear_login_failures(email: str) -> None:
    _login_failures.clear(LOGIN_FAILURES_PER_EMAIL, "login", _email_key(email))


def reset_login_failures() -> None:
    _login_storage.reset()
