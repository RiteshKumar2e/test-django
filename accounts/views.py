"""Views for user registration, login, logout, and author dashboard."""

from django.contrib import messages
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.contrib.auth.views import LoginView, LogoutView
from django.shortcuts import redirect, render

from blog.models import Post

from .forms import EditorialAuthenticationForm, UserRegistrationForm


def register_view(request):
    """Register a new writer account and log them in."""
    if request.user.is_authenticated:
        return redirect("blog:home")

    if request.method == "POST":
        form = UserRegistrationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, f"Welcome to Meridian, {user.first_name or user.username}!")
            return redirect("blog:home")
    else:
        form = UserRegistrationForm()

    return render(request, "accounts/register.html", {"form": form})


class EditorialLoginView(LoginView):
    """User login view."""

    template_name = "accounts/login.html"
    authentication_form = EditorialAuthenticationForm
    redirect_authenticated_user = True

    def form_valid(self, form):
        messages.success(self.request, f"Welcome back, {form.get_user().username}.")
        return super().form_valid(form)


class EditorialLogoutView(LogoutView):
    """User logout view."""

    def dispatch(self, request, *args, **kwargs):
        if request.method == "POST" and request.user.is_authenticated:
            messages.info(request, "You have been signed out.")
        return super().dispatch(request, *args, **kwargs)


@login_required
def dashboard_view(request):
    """Display the authenticated user's own articles."""
    user_posts = Post.objects.filter(author=request.user).select_related("category")
    return render(
        request,
        "accounts/dashboard.html",
        {
            "user_posts": user_posts,
        },
    )
