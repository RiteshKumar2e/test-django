"""Forms for blog articles, comments, and contact inquiries."""

from django import forms

from .models import Comment, ContactMessage, Post


class PostForm(forms.ModelForm):
    """Form for creating and editing blog posts."""

    class Meta:
        model = Post
        fields = ("title", "category", "excerpt", "content", "featured_image", "is_published")
        widgets = {
            "title": forms.TextInput(attrs={"class": "form-control", "placeholder": "Enter a compelling headline"}),
            "category": forms.Select(attrs={"class": "form-control"}),
            "excerpt": forms.Textarea(
                attrs={
                    "class": "form-control",
                    "rows": 3,
                    "placeholder": "Brief editorial summary (auto-generated if left blank)",
                }
            ),
            "content": forms.Textarea(
                attrs={
                    "class": "form-control",
                    "rows": 14,
                    "placeholder": "Write your article here...",
                }
            ),
            "featured_image": forms.ClearableFileInput(attrs={"class": "form-control"}),
            "is_published": forms.CheckboxInput(attrs={"class": "form-check-input"}),
        }


class CommentForm(forms.ModelForm):
    """Form for submitting comments on an article."""

    class Meta:
        model = Comment
        fields = ("author_name", "body")
        widgets = {
            "author_name": forms.TextInput(attrs={"class": "form-control", "placeholder": "Your name"}),
            "body": forms.Textarea(
                attrs={
                    "class": "form-control",
                    "rows": 4,
                    "placeholder": "Share your thoughts on this article...",
                }
            ),
        }


class ContactForm(forms.ModelForm):
    """Form for reader inquiries on the Contact page."""

    class Meta:
        model = ContactMessage
        fields = ("name", "email", "subject", "message")
        widgets = {
            "name": forms.TextInput(attrs={"class": "form-control", "placeholder": "Jane Doe"}),
            "email": forms.EmailInput(attrs={"class": "form-control", "placeholder": "jane@example.com"}),
            "subject": forms.TextInput(attrs={"class": "form-control", "placeholder": "How can we help?"}),
            "message": forms.Textarea(
                attrs={
                    "class": "form-control",
                    "rows": 5,
                    "placeholder": "Write your message...",
                }
            ),
        }
