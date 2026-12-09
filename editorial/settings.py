"""Django settings for the Meridian Editorial Blog project."""

import os
import sqlite3
from pathlib import Path

import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY",
    "django-insecure-editorial-blog-dev-key-change-in-production",
)

# Default to Debug=False when running in a hosted environment (PORT set), True locally.
_default_debug = "False" if os.environ.get("PORT") else "True"
DEBUG = os.environ.get("DJANGO_DEBUG", _default_debug).lower() in ("true", "1", "yes")

ALLOWED_HOSTS = [
    h.strip()
    for h in os.environ.get(
        "DJANGO_ALLOWED_HOSTS",
        os.environ.get("ALLOWED_HOSTS", "*"),
    ).split(",")
    if h.strip()
]

_csrf_raw = os.environ.get(
    "DJANGO_CSRF_TRUSTED_ORIGINS",
    os.environ.get("CSRF_TRUSTED_ORIGINS", "https://test-django.riteshkr.xyz"),
)
CSRF_TRUSTED_ORIGINS = [
    o.strip()
    for o in _csrf_raw.split(",")
    if o.strip()
]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "blog",
    "accounts",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "editorial.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "blog.context_processors.global_categories",
            ],
        },
    },
]

WSGI_APPLICATION = "editorial.wsgi.application"


def _can_open_sqlite(path: Path) -> bool:
    """Verify SQLite can actually open and write to the given path."""
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(path))
        conn.execute("CREATE TABLE IF NOT EXISTS _rw_probe (id INTEGER);")
        conn.execute("DROP TABLE _rw_probe;")
        conn.commit()
        conn.close()
        return True
    except (OSError, sqlite3.Error):
        return False


def _resolve_sqlite_path() -> Path:
    """Pick the first SQLite path that can actually be opened by SQLite."""
    candidates: list[Path] = []
    if os.environ.get("DJANGO_DB_PATH"):
        candidates.append(Path(os.environ["DJANGO_DB_PATH"]))
    candidates.append(BASE_DIR / "db.sqlite3")
    candidates.append(Path("/tmp/meridian_db.sqlite3"))

    for candidate in candidates:
        if _can_open_sqlite(candidate):
            return candidate
    return Path("/tmp/meridian_db.sqlite3")


def _resolve_media_root() -> Path:
    """Pick a writable directory for uploaded and seeded media files."""
    for candidate in (BASE_DIR / "media", Path("/tmp/meridian_media")):
        try:
            candidate.mkdir(parents=True, exist_ok=True)
            probe = candidate / ".write_test"
            probe.write_text("ok", encoding="utf-8")
            probe.unlink()
            return candidate
        except OSError:
            continue
    return Path("/tmp/meridian_media")


if os.environ.get("DATABASE_URL"):
    DATABASES = {
        "default": dj_database_url.config(conn_max_age=600),
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": _resolve_sqlite_path(),
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATICFILES_DIRS = [BASE_DIR / "static"]
STATIC_ROOT = BASE_DIR / "staticfiles"

STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}

MEDIA_URL = "/media/"
MEDIA_ROOT = _resolve_media_root()

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

LOGIN_URL = "accounts:login"
LOGIN_REDIRECT_URL = "blog:home"
LOGOUT_REDIRECT_URL = "blog:home"
