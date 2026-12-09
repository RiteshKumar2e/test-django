"""URL routing for accounts."""

from django.urls import path

from . import views

app_name = "accounts"

urlpatterns = [
    path("register/", views.register_view, name="register"),
    path("login/", views.EditorialLoginView.as_view(), name="login"),
    path("logout/", views.EditorialLogoutView.as_view(), name="logout"),
    path("dashboard/", views.dashboard_view, name="dashboard"),
    path("forgot-password/", views.forgot_password_view, name="forgot_password"),
]
