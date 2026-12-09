"""Views for the Meridian Editorial Blog."""

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.core.paginator import Paginator
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404, redirect, render

from .forms import CommentForm, ContactForm, PostForm
from .models import Category, Post


def home(request):
    """Editorial homepage with featured story, latest articles, and category sections."""
    published_posts = (
        Post.objects.filter(is_published=True)
        .select_related("author", "category")
        .order_by("-published_at")
    )

    featured_post = published_posts.filter(is_featured=True).first() or published_posts.first()

    latest_posts = published_posts
    if featured_post:
        latest_posts = latest_posts.exclude(pk=featured_post.pk)
    latest_posts = latest_posts[:6]

    categories = (
        Category.objects.annotate(
            post_count=Count("posts", filter=Q(posts__is_published=True))
        )
        .filter(post_count__gt=0)
        .order_by("-post_count", "name")
    )

    category_sections = []
    for category in categories[:3]:
        cat_posts = published_posts.filter(category=category)[:3]
        if cat_posts:
            category_sections.append({"category": category, "posts": cat_posts})

    return render(
        request,
        "blog/home.html",
        {
            "featured_post": featured_post,
            "latest_posts": latest_posts,
            "categories": categories,
            "category_sections": category_sections,
        },
    )


def post_list(request):
    """Paginated article archive with search and category filtering."""
    query = request.GET.get("q", "").strip()
    category_slug = request.GET.get("category", "").strip()

    posts = Post.objects.filter(is_published=True).select_related("author", "category")

    active_category = None
    if category_slug:
        active_category = get_object_or_404(Category, slug=category_slug)
        posts = posts.filter(category=active_category)

    if query:
        posts = posts.filter(
            Q(title__icontains=query)
            | Q(excerpt__icontains=query)
            | Q(content__icontains=query)
            | Q(author__username__icontains=query)
            | Q(author__first_name__icontains=query)
            | Q(author__last_name__icontains=query)
        )

    categories = Category.objects.annotate(
        post_count=Count("posts", filter=Q(posts__is_published=True))
    ).order_by("name")

    paginator = Paginator(posts, 6)
    page_obj = paginator.get_page(request.GET.get("page"))

    return render(
        request,
        "blog/post_list.html",
        {
            "page_obj": page_obj,
            "categories": categories,
            "active_category": active_category,
            "query": query,
        },
    )


def post_detail(request, slug):
    """Article detail view with related stories and comment submission."""
    post = get_object_or_404(
        Post.objects.select_related("author", "category"),
        slug=slug,
    )
    if not post.is_published and post.author != request.user and not request.user.is_staff:
        post = get_object_or_404(Post, slug=slug, is_published=True)

    comments = post.comments.filter(is_approved=True).select_related("author")

    if request.method == "POST":
        form = CommentForm(request.POST)
        if form.is_valid():
            comment = form.save(commit=False)
            comment.post = post
            if request.user.is_authenticated:
                comment.author = request.user
                if not comment.author_name:
                    comment.author_name = request.user.get_full_name() or request.user.username
            comment.save()
            messages.success(request, "Your comment has been published.")
            return redirect("blog:post_detail", slug=post.slug)
    else:
        initial = {}
        if request.user.is_authenticated:
            initial["author_name"] = request.user.get_full_name() or request.user.username
        form = CommentForm(initial=initial)

    related_posts = (
        Post.objects.filter(is_published=True, category=post.category)
        .exclude(pk=post.pk)
        .select_related("author", "category")[:3]
        if post.category
        else Post.objects.none()
    )

    return render(
        request,
        "blog/post_detail.html",
        {
            "post": post,
            "comments": comments,
            "comment_form": form,
            "related_posts": related_posts,
        },
    )


@login_required
def post_create(request):
    """Create a new blog article."""
    if request.method == "POST":
        form = PostForm(request.POST, request.FILES)
        if form.is_valid():
            post = form.save(commit=False)
            post.author = request.user
            post.save()
            messages.success(request, "Your article has been created.")
            return redirect(post.get_absolute_url())
    else:
        form = PostForm()

    return render(
        request,
        "blog/post_form.html",
        {"form": form, "is_edit": False},
    )


@login_required
def post_edit(request, slug):
    """Edit an existing article owned by the current user."""
    post = get_object_or_404(Post, slug=slug, author=request.user)

    if request.method == "POST":
        form = PostForm(request.POST, request.FILES, instance=post)
        if form.is_valid():
            updated = form.save()
            messages.success(request, "Your article has been updated.")
            return redirect(updated.get_absolute_url())
    else:
        form = PostForm(instance=post)

    return render(
        request,
        "blog/post_form.html",
        {"form": form, "post": post, "is_edit": True},
    )


@login_required
def post_delete(request, slug):
    """Delete an article owned by the current user."""
    post = get_object_or_404(Post, slug=slug, author=request.user)

    if request.method == "POST":
        title = post.title
        post.delete()
        messages.success(request, f'"{title}" has been deleted.')
        return redirect("accounts:dashboard")

    return render(request, "blog/post_confirm_delete.html", {"post": post})


def about(request):
    """Editorial About page."""
    stats = {
        "articles": Post.objects.filter(is_published=True).count(),
        "categories": Category.objects.count(),
        "authors": User.objects.filter(posts__is_published=True).distinct().count(),
    }
    return render(request, "blog/about.html", {"stats": stats})


def contact(request):
    """Contact page with persisted inquiry form."""
    if request.method == "POST":
        form = ContactForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Thank you for reaching out. Our editorial team has received your message.")
            return redirect("blog:contact")
    else:
        form = ContactForm()

    return render(request, "blog/contact.html", {"form": form})
