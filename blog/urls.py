"""URL routing for the blog application."""

from django.urls import path

from . import views

app_name = "blog"

urlpatterns = [
    path("", views.home, name="home"),
    path("articles/", views.post_list, name="post_list"),
    path("articles/new/", views.post_create, name="post_create"),
    path("articles/<slug:slug>/", views.post_detail, name="post_detail"),
    path("articles/<slug:slug>/edit/", views.post_edit, name="post_edit"),
    path("articles/<slug:slug>/delete/", views.post_delete, name="post_delete"),
    path("about/", views.about, name="about"),
    path("contact/", views.contact, name="contact"),
]
