"""Django Admin configuration for the Meridian Editorial Blog."""

from django.contrib import admin

from .models import Category, Comment, ContactMessage, Post

admin.site.site_header = "Meridian Editorial Admin"
admin.site.site_title = "Meridian Admin"
admin.site.index_title = "Publication Management"


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "created_at")
    search_fields = ("name", "description")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "author",
        "category",
        "is_featured",
        "is_published",
        "published_at",
    )
    list_filter = ("is_published", "is_featured", "category", "published_at")
    search_fields = ("title", "excerpt", "content", "author__username")
    prepopulated_fields = {"slug": ("title",)}
    list_editable = ("is_featured", "is_published")
    date_hierarchy = "published_at"
    raw_id_fields = ("author",)


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("author_name", "post", "is_approved", "created_at")
    list_filter = ("is_approved", "created_at")
    search_fields = ("author_name", "body", "post__title")
    list_editable = ("is_approved",)


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("subject", "name", "email", "is_resolved", "created_at")
    list_filter = ("is_resolved", "created_at")
    search_fields = ("name", "email", "subject", "message")
    list_editable = ("is_resolved",)
