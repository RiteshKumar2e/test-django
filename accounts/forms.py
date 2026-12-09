"""Forms for user registration and authentication."""

import re
from django import forms
from django.contrib.auth import authenticate
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.contrib.auth.models import User


class UserRegistrationForm(UserCreationForm):
    """Registration form with full name, unique email, password confirmation, and terms."""

    full_name = forms.CharField(
        max_length=150,
        required=True,
        label="Full name",
        widget=forms.TextInput(
            attrs={
                "autocomplete": "name",
                "placeholder": "Elena Vance",
            }
        ),
    )
    email = forms.EmailField(
        required=True,
        label="Email address",
        widget=forms.EmailInput(
            attrs={
                "autocomplete": "email",
                "placeholder": "name@example.com",
            }
        ),
    )
    accept_terms = forms.BooleanField(
        required=True,
        label="I agree to the Terms and Conditions",
        error_messages={"required": "Please accept the terms and conditions to continue."},
    )

    class Meta:
        model = User
        fields = ("full_name", "email")

    def clean_email(self):
        email = (self.cleaned_data.get("email") or "").strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("An account with this email address already exists.")
        return email

    def save(self, commit=True):
        user = super().save(commit=False)
        email = self.cleaned_data["email"]
        full_name = (self.cleaned_data.get("full_name") or "").strip()
        parts = full_name.split(None, 1)
        user.first_name = parts[0] if parts else ""
        user.last_name = parts[1] if len(parts) > 1 else ""
        user.email = email

        # Derive a unique username from email prefix
        base_username = re.sub(r"[^a-zA-Z0-9_]", "_", email.split("@")[0])[:24] or "author"
        candidate = base_username
        counter = 1
        while User.objects.filter(username__iexact=candidate).exists():
            candidate = f"{base_username[:20]}_{counter}"
            counter += 1
        user.username = candidate

        if commit:
            user.save()
        return user


class EditorialAuthenticationForm(AuthenticationForm):
    """Authentication form supporting email or username and keep-me-signed-in."""

    username = forms.CharField(
        label="Email",
        widget=forms.TextInput(
            attrs={
                "autofocus": True,
                "autocomplete": "email",
                "placeholder": "name@example.com",
            }
        ),
    )
    password = forms.CharField(
        label="Password",
        strip=False,
        widget=forms.PasswordInput(
            attrs={
                "autocomplete": "current-password",
                "placeholder": "Enter your password",
            }
        ),
    )
    remember_me = forms.BooleanField(required=False, initial=True, label="Keep me signed in")

    def clean(self):
        identifier = (self.cleaned_data.get("username") or "").strip()
        password = self.cleaned_data.get("password")

        if identifier and password:
            lookup_username = identifier
            if "@" in identifier:
                matched_user = User.objects.filter(email__iexact=identifier).first()
                if matched_user:
                    lookup_username = matched_user.username

            self.user_cache = authenticate(
                self.request,
                username=lookup_username,
                password=password,
            )
            if self.user_cache is None:
                raise self.get_invalid_login_error()
            self.confirm_login_allowed(self.user_cache)

        return self.cleaned_data
