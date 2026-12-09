# Meridian — Django Editorial Blog

A modern, lightweight, full-featured blogging platform built with **Django**, **SQLite**, **HTML5**, **CSS3**, and **JavaScript**. Designed with a warm editorial aesthetic, responsive layout, and clean separation of concerns across Django apps.

## Features

- **Editorial Homepage (`/`)**: Highlights a featured story, latest articles, topic pills, and curated category sections.
- **Article Archive (`/articles/`)**: Full-text search across titles, excerpts, content, and authors, combined with category filtering and pagination.
- **Article Detail Pages (`/articles/<slug>/`)**: Editorial reading measure, reading time estimate, featured cover image, reading progress bar, related articles, and reader comments.
- **User Accounts (`/accounts/`)**: Registration, login, logout, and an **Author Studio** dashboard (`/accounts/dashboard/`) where authenticated users can create, edit, and delete their own posts.
- **About & Contact Pages (`/about/`, `/contact/`)**: Publication overview with live stats and a persisted Contact form manageable in Django Admin.
- **Django Admin (`/admin/`)**: Full management of Users, Categories, Posts, Comments, and Contact Messages.
- **Sample Content Seeder**: `python manage.py seed_blog` populates categories, sample authors, generated editorial cover images, articles, and comments.

## Project Structure

```text
.
├── accounts/               # Registration, authentication, and author dashboard
├── blog/                   # Models, views, forms, admin, URLs, and seed command
│   └── management/commands/seed_blog.py
├── editorial/              # Project settings, root URLs, and WSGI config
├── static/
│   ├── css/style.css       # Editorial design system & responsive styles
│   └── js/main.js          # Mobile nav, alert dismissal, reading progress bar
├── templates/
│   ├── base.html
│   ├── accounts/
│   └── blog/
├── manage.py
├── requirements.txt
└── README.md
```

## Setup Instructions

1. **Create and activate a virtual environment** (recommended):
   ```bash
   python -m venv .venv
   # Windows PowerShell:
   .venv\Scripts\Activate.ps1
   # macOS/Linux:
   # source .venv/bin/activate
   ```

2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Apply database migrations**:
   ```bash
   python manage.py migrate
   ```

4. **Seed sample blog posts and categories**:
   ```bash
   python manage.py seed_blog
   ```

5. **Create an admin superuser** (optional, for `/admin/`):
   ```bash
   python manage.py createsuperuser
   ```

6. **Run the development server**:
   ```bash
   python manage.py runserver
   ```
   Open `http://127.0.0.1:8000/` in your browser.

## Running Tests

```bash
python manage.py test
```
