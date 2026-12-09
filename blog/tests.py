"""Tests for the Meridian Editorial Blog."""

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse

from .models import Category, Comment, ContactMessage, Post


class BlogPlatformTests(TestCase):
    """Verify public pages, search/filtering, auth, CRUD ownership, comments, and contact."""

    def setUp(self):
        self.author = User.objects.create_user(
            username="alice",
            password="Password123!",
            first_name="Alice",
            last_name="Writer",
            email="alice@example.com",
        )
        self.other_user = User.objects.create_user(
            username="bob",
            password="Password123!",
            email="bob@example.com",
        )
        self.cat_eng = Category.objects.create(name="Engineering")
        self.cat_design = Category.objects.create(name="Design")

        self.featured_post = Post.objects.create(
            title="Featured Systems Essay",
            author=self.author,
            category=self.cat_eng,
            content="Detailed engineering architecture discussion.",
            is_featured=True,
            is_published=True,
        )
        self.design_post = Post.objects.create(
            title="Typography Craft",
            author=self.author,
            category=self.cat_design,
            content="Editorial layout and reading rhythm.",
            is_featured=False,
            is_published=True,
        )

    def test_homepage_renders_featured_and_latest_posts(self):
        response = self.client.get(reverse("blog:home"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, self.featured_post.title)
        self.assertContains(response, self.design_post.title)
        self.assertContains(response, "Engineering")

    def test_post_list_search_and_category_filter(self):
        response = self.client.get(reverse("blog:post_list"), {"q": "Typography"})
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Typography Craft")
        self.assertNotContains(response, "Featured Systems Essay")

        cat_response = self.client.get(
            reverse("blog:post_list"), {"category": self.cat_eng.slug}
        )
        self.assertEqual(cat_response.status_code, 200)
        self.assertContains(cat_response, "Featured Systems Essay")
        self.assertNotContains(cat_response, "Typography Craft")

    def test_post_detail_and_comment_submission(self):
        url = self.featured_post.get_absolute_url()
        response = self.client.post(
            url,
            {"author_name": "Reader One", "body": "Thoughtful article!"},
        )
        self.assertRedirects(response, url)
        self.assertEqual(Comment.objects.filter(post=self.featured_post).count(), 1)

    def test_authenticated_user_can_create_edit_and_delete_own_post(self):
        self.client.login(username="alice", password="Password123!")

        create_resp = self.client.post(
            reverse("blog:post_create"),
            {
                "title": "New Author Story",
                "category": self.cat_eng.pk,
                "excerpt": "Short summary.",
                "content": "Full body content for the new story.",
                "is_published": True,
            },
        )
        created_post = Post.objects.get(title="New Author Story")
        self.assertRedirects(create_resp, created_post.get_absolute_url())

        edit_resp = self.client.post(
            reverse("blog:post_edit", kwargs={"slug": created_post.slug}),
            {
                "title": "Updated Author Story",
                "category": self.cat_design.pk,
                "excerpt": "Updated summary.",
                "content": "Updated body content.",
                "is_published": True,
            },
        )
        created_post.refresh_from_db()
        self.assertEqual(created_post.title, "Updated Author Story")
        self.assertRedirects(edit_resp, created_post.get_absolute_url())

        del_resp = self.client.post(
            reverse("blog:post_delete", kwargs={"slug": created_post.slug})
        )
        self.assertRedirects(del_resp, reverse("accounts:dashboard"))
        self.assertFalse(Post.objects.filter(pk=created_post.pk).exists())

    def test_user_cannot_edit_or_delete_another_users_post(self):
        self.client.login(username="bob", password="Password123!")
        edit_resp = self.client.get(
            reverse("blog:post_edit", kwargs={"slug": self.featured_post.slug})
        )
        del_resp = self.client.post(
            reverse("blog:post_delete", kwargs={"slug": self.featured_post.slug})
        )
        self.assertEqual(edit_resp.status_code, 404)
        self.assertEqual(del_resp.status_code, 404)

    def test_about_and_contact_pages(self):
        about_resp = self.client.get(reverse("blog:about"))
        self.assertEqual(about_resp.status_code, 200)

        contact_resp = self.client.post(
            reverse("blog:contact"),
            {
                "name": "Sam Reader",
                "email": "sam@example.com",
                "subject": "Pitch",
                "message": "I would love to contribute an essay.",
            },
        )
        self.assertRedirects(contact_resp, reverse("blog:contact"))
        self.assertEqual(ContactMessage.objects.count(), 1)
