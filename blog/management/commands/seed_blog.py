"""Seed sample categories, authors, featured images, articles, and comments."""

from datetime import timedelta
from io import BytesIO

from django.contrib.auth.models import User
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image, ImageDraw

from blog.models import Category, Comment, Post


def _make_editorial_image(palette: tuple[tuple[int, int, int], tuple[int, int, int]], accent: tuple[int, int, int]) -> ContentFile:
    """Generate a clean editorial geometric cover image using Pillow."""
    width, height = 1200, 750
    img = Image.new("RGB", (width, height), palette[0])
    draw = ImageDraw.Draw(img)

    c1, c2 = palette
    for y in range(height):
        ratio = y / height
        r = int(c1[0] * (1 - ratio) + c2[0] * ratio)
        g = int(c1[1] * (1 - ratio) + c2[1] * ratio)
        b = int(c1[2] * (1 - ratio) + c2[2] * ratio)
        draw.line([(0, y), (width, y)], fill=(r, g, b))

    # Minimal editorial geometric shapes
    draw.ellipse([760, 120, 1120, 480], outline=accent, width=3)
    draw.ellipse([820, 180, 1060, 420], fill=accent)
    draw.rectangle([90, 520, 460, 526], fill=accent)
    draw.rectangle([90, 550, 320, 554], fill=(255, 255, 255))

    buf = BytesIO()
    img.save(buf, format="PNG")
    return ContentFile(buf.getvalue())


class Command(BaseCommand):
    help = "Populate the database with sample editorial categories, authors, posts, and comments."

    def handle(self, *args, **options):
        if Post.objects.exists():
            self.stdout.write(self.style.WARNING("Database already contains posts. Skipping seed."))
            return

        # Authors
        elena, _ = User.objects.get_or_create(
            username="elena_vance",
            defaults={
                "first_name": "Elena",
                "last_name": "Vance",
                "email": "elena@meridianjournal.example",
            },
        )
        if not elena.has_usable_password():
            elena.set_password("MeridianDemo123!")
            elena.save()

        marcus, _ = User.objects.get_or_create(
            username="marcus_chen",
            defaults={
                "first_name": "Marcus",
                "last_name": "Chen",
                "email": "marcus@meridianjournal.example",
            },
        )
        if not marcus.has_usable_password():
            marcus.set_password("MeridianDemo123!")
            marcus.save()

        # Categories
        categories_data = [
            ("Engineering", "Deep dives into software architecture, systems, and reliability."),
            ("Design", "Typography, interface craft, and human-centered product thinking."),
            ("Culture", "Essays on digital life, creative work, and technology's human impact."),
            ("Productivity", "Sustainable workflows, focus, and deliberate team habits."),
        ]
        categories = {}
        for name, desc in categories_data:
            cat, _ = Category.objects.get_or_create(name=name, defaults={"description": desc})
            categories[name] = cat

        now = timezone.now()

        sample_posts = [
            {
                "title": "The Quiet Craft of Boring Software Architecture",
                "author": elena,
                "category": categories["Engineering"],
                "is_featured": True,
                "days_ago": 1,
                "palette": ((24, 34, 54), (42, 61, 92)),
                "accent": (217, 119, 6),
                "excerpt": "Why the most resilient systems are built from predictable primitives, clear boundaries, and fewer moving parts.",
                "content": (
                    "Every few years, our industry invents a new vocabulary for complexity. Distributed topologies, "
                    "multi-layered abstractions, and ornate orchestration pipelines promise effortless scale—yet most "
                    "teams spend their mornings debugging glue code they never needed in the first place.\n\n"
                    "Boring architecture is not a lack of ambition. It is a deliberate choice to spend your complexity "
                    "budget where your product actually differentiates. A well-indexed relational database, a clean "
                    "request-response lifecycle, and server-rendered templates can carry a product further than most "
                    "engineers expect.\n\n"
                    "When a system is easy to reason about, onboarding takes days instead of quarters. Incidents become "
                    "diagnostic exercises rather than archaeological digs. And perhaps most importantly, your team "
                    "retains the energy to focus on the craft of the user experience.\n\n"
                    "Simplicity is rarely accidental. It requires saying no to cleverness when clarity will do."
                ),
            },
            {
                "title": "Editorial Typography on the Modern Web",
                "author": marcus,
                "category": categories["Design"],
                "is_featured": False,
                "days_ago": 2,
                "palette": ((68, 40, 32), (112, 66, 52)),
                "accent": (245, 158, 11),
                "excerpt": "How generous line height, measured column widths, and warm paper tones transform long-form reading online.",
                "content": (
                    "Reading on a screen shouldn't feel like scanning a spreadsheet. Yet many content platforms treat "
                    "articles as secondary to sidebars, pop-ups, and competing navigation chrome.\n\n"
                    "Good editorial design begins with restraint. Setting body copy between 60 and 72 characters per "
                    "line gives the eye a natural rhythm. Pairing a expressive serif for headlines and prose with a "
                    "neutral sans-serif for metadata creates immediate hierarchy without visual noise.\n\n"
                    "Color temperature matters just as much. Pure white backgrounds can feel sterile under late-night "
                    "reading lamps; shifting slightly toward warm paper tones softens contrast while keeping ink sharp "
                    "and legible."
                ),
            },
            {
                "title": "Designing Calm Tools in an Age of Notifications",
                "author": elena,
                "category": categories["Culture"],
                "is_featured": False,
                "days_ago": 4,
                "palette": ((28, 52, 47), (48, 86, 76)),
                "accent": (251, 191, 36),
                "excerpt": "What happens when software respects attention instead of competing for every spare second?",
                "content": (
                    "Most modern software is designed to interrupt. Badges, red dots, and real-time feeds turn every "
                    "workspace into a slot machine of minor urgency.\n\n"
                    "Calm tools take the opposite stance: they wait quietly until you need them. They favor asynchronous "
                    "clarity over instant chatter, and legible summaries over endless streams.\n\n"
                    "Building calm software doesn't mean removing capability—it means structuring information so the "
                    "reader remains in control of their own pace."
                ),
            },
            {
                "title": "Why Small Teams Outship Large Organizations",
                "author": marcus,
                "category": categories["Productivity"],
                "is_featured": False,
                "days_ago": 6,
                "palette": ((45, 42, 68), (79, 73, 117)),
                "accent": (249, 115, 22),
                "excerpt": "Communication overhead grows quadratically; small, autonomous teams keep feedback loops tight.",
                "content": (
                    "When a team of four decides to change a product direction, they talk for twenty minutes over "
                    "coffee and ship the update before lunch. When a team of forty tries to make the same change, "
                    "it requires three alignment decks and two cross-functional sign-offs.\n\n"
                    "Small teams thrive because context is shared effortlessly. Everyone knows why a decision was made, "
                    "what trade-offs were accepted, and who is responsible for the outcome."
                ),
            },
            {
                "title": "SQLite in Production: A Practical Perspective",
                "author": elena,
                "category": categories["Engineering"],
                "is_featured": False,
                "days_ago": 8,
                "palette": ((30, 41, 59), (51, 65, 85)),
                "accent": (56, 189, 248),
                "excerpt": "Single-file databases have quietly matured into a powerhouse for content platforms and indie apps.",
                "content": (
                    "For years, conventional wisdom treated SQLite as a toy database suitable only for local prototypes. "
                    "That assumption hasn't aged well.\n\n"
                    "With Write-Ahead Logging (WAL) enabled, modern hardware, and zero network round-trips between your "
                    "application and storage engine, SQLite delivers sub-millisecond reads and effortless backups.\n\n"
                    "For editorial sites, internal tools, and read-heavy web applications, removing database server "
                    "administration frees up hours of operational overhead every month."
                ),
            },
            {
                "title": "The Art of Writing Clear Technical Documentation",
                "author": marcus,
                "category": categories["Design"],
                "is_featured": False,
                "days_ago": 10,
                "palette": ((63, 46, 33), (104, 78, 57)),
                "accent": (253, 186, 116),
                "excerpt": "Great documentation anticipates the reader's next question and respects their time.",
                "content": (
                    "Documentation is often written after the code is finished, by someone who already knows how "
                    "everything works. That gap in perspective is why so many READMEs feel cryptic to newcomers.\n\n"
                    "Start with the outcome the reader wants to achieve, show a working example early, and keep "
                    "reference tables concise. Good docs are an act of empathy."
                ),
            },
        ]

        created_posts = []
        for idx, item in enumerate(sample_posts, start=1):
            post = Post(
                title=item["title"],
                author=item["author"],
                category=item["category"],
                excerpt=item["excerpt"],
                content=item["content"],
                is_featured=item["is_featured"],
                is_published=True,
                published_at=now - timedelta(days=item["days_ago"]),
            )
            img_file = _make_editorial_image(item["palette"], item["accent"])
            post.featured_image.save(f"editorial-cover-{idx}.png", img_file, save=False)
            post.save()
            created_posts.append(post)

        # Sample comments on the featured post
        Comment.objects.create(
            post=created_posts[0],
            author=marcus,
            author_name="Marcus Chen",
            body="Couldn't agree more. Every time we've replaced an over-engineered pipeline with a simple relational model, velocity doubled.",
        )
        Comment.objects.create(
            post=created_posts[0],
            author_name="Aisha Patel",
            body="Great read! The point about spending your complexity budget only where your product differentiates really resonated.",
        )

        self.stdout.write(self.style.SUCCESS(f"Seeded {len(created_posts)} articles, {len(categories)} categories, and sample comments."))
