"""Views for user registration, login, logout, password reset, and author dashboard."""

from django.contrib import messages
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.contrib.auth.views import LoginView, LogoutView
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.urls import reverse

from blog.models import Post

from .forms import EditorialAuthenticationForm, UserRegistrationForm


def _is_ajax_request(request) -> bool:
    return (
        request.headers.get("X-Requested-With") == "XMLHttpRequest"
        or "application/json" in request.headers.get("Accept", "")
    )


def register_view(request):
    """Register a new writer account and log them in."""
    if request.user.is_authenticated:
        return redirect("blog:home")

    if request.method == "POST":
        form = UserRegistrationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            display_name = user.first_name or user.username
            messages.success(request, f"Welcome to Meridian, {display_name}!")
            if _is_ajax_request(request):
                return JsonResponse(
                    {
                        "success": True,
                        "redirect_url": reverse("blog:home"),
                        "message": f"Welcome, {display_name}. Your account is ready.",
                    }
                )
            return redirect("blog:home")

        if _is_ajax_request(request):
            errors = {
                field: [str(err) for err in errs]
                for field, errs in form.errors.items()
            }
            first_error = next(iter(errors.values()))[0] if errors else "Please check your details."
            return JsonResponse(
                {"success": False, "error": first_error, "errors": errors},
                status=400,
            )
    else:
        form = UserRegistrationForm()

    return render(request, "accounts/register.html", {"form": form})


class EditorialLoginView(LoginView):
    """User login view with remember-me session handling and JSON API support."""

    template_name = "accounts/login.html"
    authentication_form = EditorialAuthenticationForm
    redirect_authenticated_user = True

    def form_valid(self, form):
        user = form.get_user()
        login(self.request, user)

        if form.cleaned_data.get("remember_me"):
            self.request.session.set_expiry(1209600)  # 14 days
        else:
            self.request.session.set_expiry(0)  # Browser session

        display_name = user.first_name or user.username
        messages.success(self.request, f"Welcome back, {display_name}.")

        if _is_ajax_request(self.request):
            return JsonResponse(
                {
                    "success": True,
                    "redirect_url": self.get_success_url(),
                    "message": f"Welcome back, {display_name}.",
                }
            )
        return redirect(self.get_success_url())

    def form_invalid(self, form):
        if _is_ajax_request(self.request):
            error_msg = "Invalid email or password. Please check your credentials and try again."
            if form.non_field_errors():
                error_msg = str(form.non_field_errors()[0])
            return JsonResponse({"success": False, "error": error_msg}, status=400)
        return super().form_invalid(form)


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


def forgot_password_view(request):
    """Reset password experience with two-screen flow and AJAX support."""
    sent = request.GET.get("sent") == "1"
    submitted_email = ""

    if request.method == "POST":
        email = (request.POST.get("email") or "").strip()
        if not email or "@" not in email:
            if _is_ajax_request(request):
                return JsonResponse(
                    {"success": False, "error": "Please enter a valid email address."},
                    status=400,
                )
            messages.error(request, "Please enter a valid email address.")
        else:
            submitted_email = email
            if _is_ajax_request(request):
                return JsonResponse({"success": True, "email": email})
            sent = True

    return render(
        request,
        "accounts/forgot_password.html",
        {"sent": sent, "submitted_email": submitted_email},
    )
