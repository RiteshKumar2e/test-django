"""WSGI config for the Meridian Editorial Blog."""

import os

from django.core.management import call_command
from django.core.wsgi import get_wsgi_application
from django.db import connection

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "editorial.settings")

application = get_wsgi_application()


def _bootstrap_database() -> None:
    """Ensure migrations and sample content exist when starting in a fresh container."""
    try:
        tables = connection.introspection.table_names()
        if "blog_post" not in tables:
            call_command("migrate", "--noinput", verbosity=0)
            call_command("seed_blog", verbosity=0)
    except Exception:
        # Never block WSGI import if DB bootstrap is handled externally
        pass


_bootstrap_database()
