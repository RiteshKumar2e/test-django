"""Tests for accounts authentication, registration, forgot password, and Aurora UI."""

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse


class AccountsAuthTests(TestCase):
    """Verify login, registration, forgot password, and shared Aurora environment."""

    def setUp(self):
        self.user = User.objects.create_user(
            username="elena_vance",
            email="elena@meridianjournal.example",
            password="Password123!",
            first_name="Elena",
        )

    def test_login_page_renders_aurora_experience(self):
        response = self.client.get(reverse("accounts:login"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Welcome back")
        self.assertContains(response, "Sign in to Lumivale and watch the sky answer.")
        self.assertContains(response, "aurora-canvas")
        self.assertContains(response, "aurora-scene.")
        self.assertContains(response, "audio-toggle-btn")
        self.assertContains(response, "Move the cursor to bend the curtains")

    def test_login_with_email_and_remember_me(self):
        response = self.client.post(
            reverse("accounts:login"),
            {
                "username": "elena@meridianjournal.example",
                "password": "Password123!",
                "remember_me": "on",
            },
        )
        self.assertRedirects(response, reverse("blog:home"))
        self.assertEqual(self.client.session.get_expiry_age(), 1209600)

    def test_ajax_login_success_and_error(self):
        bad_resp = self.client.post(
            reverse("accounts:login"),
            {"username": "elena@meridianjournal.example", "password": "wrong"},
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
        )
        self.assertEqual(bad_resp.status_code, 400)
        self.assertFalse(bad_resp.json()["success"])

        ok_resp = self.client.post(
            reverse("accounts:login"),
            {"username": "elena@meridianjournal.example", "password": "Password123!"},
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
        )
        self.assertEqual(ok_resp.status_code, 200)
        data = ok_resp.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["redirect_url"], reverse("blog:home"))

    def test_register_page_uses_shared_aurora_and_creates_user(self):
        get_resp = self.client.get(reverse("accounts:register"))
        self.assertEqual(get_resp.status_code, 200)
        self.assertContains(get_resp, "Create your account")
        self.assertContains(get_resp, "aurora-canvas")
        self.assertContains(get_resp, "strength-meter")

        post_resp = self.client.post(
            reverse("accounts:register"),
            {
                "full_name": "Aria Sterling",
                "email": "aria@example.com",
                "password1": "AuroraLights2026!",
                "password2": "AuroraLights2026!",
                "accept_terms": "on",
            },
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
        )
        self.assertEqual(post_resp.status_code, 200)
        self.assertTrue(post_resp.json()["success"])
        self.assertTrue(User.objects.filter(email="aria@example.com").exists())

    def test_forgot_password_two_screen_flow(self):
        resp = self.client.get(reverse("accounts:forgot_password"))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Reset password")
        self.assertContains(resp, "We will send a sign-in link that glows for 15 minutes.")
        self.assertContains(resp, "aurora-canvas")

        ajax_resp = self.client.post(
            reverse("accounts:forgot_password"),
            {"email": "elena@meridianjournal.example"},
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
        )
        self.assertEqual(ajax_resp.status_code, 200)
        self.assertTrue(ajax_resp.json()["success"])
