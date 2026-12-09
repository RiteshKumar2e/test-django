"""Context processors for global navigation and footer categories."""

from .models import Category


def global_categories(request):
    """Provide top categories to all templates."""
    return {
        "nav_categories": Category.objects.all()[:6],
    }
