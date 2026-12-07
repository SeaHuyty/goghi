"""Build the bulk seed data: users, follows, posts, images, likes and comments."""

import json
import random
import sys
import uuid
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[2]
SEED_DIR = Path(__file__).resolve().parent
USER_MIGRATIONS = ROOT / "go-services/services/user-service/internal/database/migrations"
POST_MIGRATIONS = ROOT / "go-services/services/post-service/internal/database/migrations"
BASE_URL = "http://localhost:8081/uploads/"

NS = uuid.UUID("6f1c2a4e-9b3d-4e5f-8a7b-0c1d2e3f4a5b")
RNG = random.Random(42)

NEW_USERS = 200
GROUP_SIM = 0.72
GROUP_SIZES = [1, 2, 3, 4]
GROUP_WEIGHTS = [40, 30, 18, 12]

EXISTING_USERS = [
    "3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01",
    "8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702",
    "c7e05a92-91d3-4f6b-8a14-3b2d7c5e9f03",
    "1b9d3e74-5a08-4c2f-96e7-d4f8a0b6c104",
    "e5a2c80d-34f1-4b79-8d6a-92c7e1f3b505",
]

EXISTING_IMAGES = [
    ("b0a1c2d3-0000-4000-8000-000000000100", "a1f0c3d2-6e5b-4a79-8c10-7d2e9b4f5a11"),
    ("b0a1c2d3-0000-4000-8000-000000000101", "a1f0c3d2-6e5b-4a79-8c10-7d2e9b4f5a11"),
    ("b0a1c2d3-0000-4000-8000-000000000102", "a1f0c3d2-6e5b-4a79-8c10-7d2e9b4f5a11"),
    ("b0a1c2d3-0000-4000-8000-000000000200", "a2e1d4c3-7f6c-4b8a-9d21-8e3f0c5a6b22"),
    ("b0a1c2d3-0000-4000-8000-000000000201", "a2e1d4c3-7f6c-4b8a-9d21-8e3f0c5a6b22"),
    ("b0a1c2d3-0000-4000-8000-000000000400", "a4c3f6a5-9b8e-4d0c-9f43-0a5b2e7c8d44"),
    ("b0a1c2d3-0000-4000-8000-000000000401", "a4c3f6a5-9b8e-4d0c-9f43-0a5b2e7c8d44"),
    ("b0a1c2d3-0000-4000-8000-000000000500", "a5b4a7f6-0c9f-4e1d-8a54-1b6c3f8d9e55"),
    ("b0a1c2d3-0000-4000-8000-000000000501", "a5b4a7f6-0c9f-4e1d-8a54-1b6c3f8d9e55"),
    ("b0a1c2d3-0000-4000-8000-000000000502", "a5b4a7f6-0c9f-4e1d-8a54-1b6c3f8d9e55"),
    ("b0a1c2d3-0000-4000-8000-000000000600", "a6c5b8a7-1d0a-4f2e-9b65-2c7d4a9e0f66"),
    ("b0a1c2d3-0000-4000-8000-000000000700", "a8e7dac9-3f2c-4b4a-9d87-4e9f6c1b2b88"),
    ("b0a1c2d3-0000-4000-8000-000000000800", "a9f8ebda-4a3d-4c5b-8e98-5f0a7d2c3c99"),
]

FAMILY = ["Chan", "Sok", "Kim", "Meas", "Vann", "Heng", "Ly", "Chea", "Seng", "Phan", "Keo", "Long", "Nhem",
          "Prak", "Ouk", "Mao", "Touch", "Hem", "Yim", "Sam", "Pich", "Ros", "Tep", "Lim", "Kong", "Chhun",
          "Ung", "Khun", "Nuon", "Sim", "By", "Eng", "Hor", "Chhay", "Pen", "Srey", "Tan", "Nget"]
GIVEN = ["Sokha", "Dara", "Bopha", "Channary", "Kosal", "Rithy", "Sophea", "Piseth", "Visal", "Sreymom",
         "Nary", "Chenda", "Sovann", "Vanna", "Rathana", "Kanha", "Sothea", "Phalla", "Makara", "Seyha",
         "Davy", "Sopheak", "Chantha", "Rachana", "Monyrath", "Sreypov", "Theara", "Vuthy", "Kimheng",
         "Lyhour", "Sokunthea", "Pisey", "Rotha", "Leakhena", "Malis", "Sitha", "Kunthea", "Raksmey",
         "Bormey", "Narith", "Panha", "Sophal", "Veasna", "Reaksa", "Socheat", "Thida", "Kolab", "Mealea",
         "Sreyleak", "Pheakdey", "Chivorn", "Samnang", "Vichet", "Kakada", "Sovannarith", "Daravuth"]
FOREIGN = ["Emma Laurent", "Lucas Meyer", "Yuki Tanaka", "Minh Nguyen", "Somchai Wong", "Ana Souza",
           "Jiwoo Park", "Liam Carter", "Mei Lin", "Arjun Mehta", "Sofia Rossi", "Noah Becker",
           "Hana Sato", "Linh Tran", "Mateo Garcia", "Chloe Martin", "Ethan Brooks", "Aisha Rahman"]
BIOS = ["Photographer · Phnom Penh", "Weekend hiker", "Coffee first, then code", "Chasing sunsets",
        "Travel notes and film photos", "Designer in Siem Reap", "Student at RUPP", "Food is my love language",
        "Mountains > beaches", "Collecting small moments", "Architecture nerd", "Plants and slow mornings",
        "ស្រលាញ់ការធ្វើដំណើរ", "ថតរូបជាចំណង់ចំណូលចិត្ត", "Building things on the web", "Road trips and playlists",
        "Night owl", "Always somewhere new", "Learning to draw", "Cat person 🐈", "Here for the views",
        "Software engineer · Battambang", "Café hopper", "Dreaming of snow"]

THEMES = {
    "forest": ["a forest", "trees in the woods"],
    "mountain": ["mountains", "a mountain peak"],
    "water": ["a lake", "a river", "a waterfall"],
    "beach": ["a beach", "the ocean", "a tropical island"],
    "desert": ["a desert", "sand dunes", "a canyon"],
    "road": ["a road trip", "an empty road", "a car"],
    "city": ["a city skyline", "a city street", "a bridge", "neon lights at night"],
    "building": ["architecture", "a building", "a castle", "a church", "a temple"],
    "interior": ["a room interior", "a cozy bedroom", "a library"],
    "sky": ["the night sky", "stars", "clouds", "a sunset", "a sunrise"],
    "snow": ["snow", "a winter landscape"],
    "nature": ["plants", "flowers", "a field", "a garden"],
    "food": ["food", "a dessert", "a cup of coffee", "a drink", "fruit", "a cafe"],
    "people": ["a woman", "a man", "a portrait of a person", "a couple", "friends", "a wedding"],
    "style": ["fashion", "makeup", "jewelry", "shoes"],
    "animal": ["a dog", "a cat", "a bird", "wild animals"],
    "tech": ["a laptop", "a desk setup", "a phone", "a video game"],
    "art": ["a poster", "a painting", "an illustration", "typography", "a screenshot with text"],
    "travel": ["a train", "a boat", "an airplane", "a bicycle", "a motorcycle"],
}

CAPTIONS = {
    "forest": ["Lost in the green 🌲", "Forest therapy.", "The trees were so quiet today.", "ព្រៃស្ងាត់ណាស់ 🌿",
               "Morning walk through the woods", "Fog between the pines"],
    "mountain": ["Worth every step of the climb ⛰️", "Up here everything feels smaller.", "Summit views",
                 "Mountains are calling", "ភ្នំស្អាតណាស់", "Thin air, big views"],
    "water": ["Still water, still mind.", "Found a quiet lake", "Waterfall chasing 💦", "River days",
              "Could stay here all afternoon", "ទឹកថ្លាណាស់"],
    "beach": ["Salt in the air 🌊", "Beach day, no notes.", "Ocean blues", "Kep weekend vibes",
              "Sand between my toes", "សមុទ្រពេលល្ងាច"],
    "desert": ["Endless dunes", "Desert silence 🏜️", "Red rocks and blue sky", "Hot, dry and beautiful",
               "Canyon light at golden hour"],
    "road": ["Road trip playlist on repeat 🚗", "Where does this road go?", "Driving with no plan",
             "Pit stop views", "ដំណើរកម្សាន្តតាមផ្លូវ", "Window seat on the highway"],
    "city": ["City lights ✨", "Streets after the rain", "Skyline from the rooftop", "Phnom Penh nights",
             "Bridges and long walks", "Neon everywhere", "ទីក្រុងពេលយប់"],
    "building": ["Architecture appreciation post", "Old walls, good stories", "Look up more often.",
                 "The details on this building 😍", "Temple morning", "Lines and light"],
    "interior": ["Cozy corner", "Room goals", "Reading nook of my dreams 📚", "Slow Sunday indoors",
                 "Soft light, quiet room"],
    "sky": ["Look at this sky 🌌", "Golden hour hit different", "Cloud watching", "Stars out tonight",
            "Sunset from the balcony", "មេឃស្អាតណាស់ថ្ងៃនេះ"],
    "snow": ["First snow ❄️", "Winter wonderland", "Cold hands, warm heart", "Everything white and quiet"],
    "nature": ["Little green things 🌱", "Flower season", "Fields for days", "My plants are thriving",
               "Garden afternoon", "ផ្កាស្អាត"],
    "food": ["Brunch was a good idea 🍳", "Dessert first.", "Coffee break ☕", "Tried this place today",
             "Homemade and proud", "ម្ហូបឆ្ងាញ់ណាស់", "Weekend treat"],
    "people": ["Good people, good day", "Candid", "Portrait practice", "Throwback to this day",
               "Main character energy", "Friends who travel together 💛"],
    "style": ["Outfit of the day", "Fit check", "New favorite piece", "Getting ready", "Details"],
    "animal": ["Look who I met 🐾", "Best friend", "Wildlife spotting", "Bird watching this morning",
               "This face though"],
    "tech": ["Desk setup update 💻", "Work mode on", "Late night coding", "New setup who dis",
             "Game night 🎮"],
    "art": ["Saving this for inspiration", "Poster design I love", "Moodboard ✨", "Art that stuck with me",
            "Type nerd stuff"],
    "travel": ["On the move 🚆", "Window seat views", "Boat ride to the island", "Two wheels, no plan",
               "Wanderlust"],
}
EXTRA_CAPTIONS = ["Photo dump 📸", "Saturday.", "Again and again.", "No caption needed.", "Weekend recap",
                  "Memories", "Take me back", "សួស្តី!", "This made my week.", "Somewhere new"]

COMMENTS = ["Stunning 😍", "Where is this?", "Love this!", "Take me there", "Beautiful shot",
            "The colors 🔥", "Need to go here", "So peaceful", "Wow", "Adding to my list",
            "ស្អាតណាស់", "Great photo!", "That light though", "Miss this place", "Goals",
            "Nice framing", "Okay this is amazing", "ល្អណាស់ 👍", "Jealous!", "Wallpaper material"]


def uid(kind: str, key) -> str:
    return str(uuid.uuid5(NS, f"{kind}:{key}"))


def q(s: str | None) -> str:
    return "NULL" if s is None else "'" + s.replace("'", "''") + "'"


def ago(minutes: int) -> str:
    return f"now() - interval '{minutes} minutes'"


def make_users() -> list[dict]:
    names, seen = [], set()
    while len(names) < NEW_USERS:
        name = RNG.choice(FOREIGN) if RNG.random() < 0.1 else f"{RNG.choice(GIVEN)} {RNG.choice(FAMILY)}"
        if name not in seen:
            seen.add(name)
            names.append(name)
    users = []
    for i, name in enumerate(names):
        handle = name.lower().replace(" ", ".")
        users.append({
            "id": uid("user", i),
            "name": name,
            "email": f"{handle}@goghi.dev",
            "bio": RNG.choice(BIOS) if RNG.random() < 0.7 else None,
            "age": RNG.randint(20 * 1440, 365 * 1440),
            "avatar": None,
        })
    return users


def group_images(emb: np.ndarray, idx: list[int]) -> list[list[int]]:
    left = set(idx)
    order = idx[:]
    RNG.shuffle(order)
    groups = []
    for i in order:
        if i not in left:
            continue
        left.discard(i)
        size = RNG.choices(GROUP_SIZES, GROUP_WEIGHTS)[0]
        group = [i]
        if size > 1 and left:
            cand = np.array(sorted(left))
            sims = emb[cand] @ emb[i]
            for j in np.argsort(-sims)[: size - 1]:
                if sims[j] >= GROUP_SIM:
                    group.append(int(cand[j]))
                    left.discard(int(cand[j]))
        groups.append(group)
    return groups


def label_images(emb: np.ndarray) -> list[str]:
    model = SentenceTransformer("clip-ViT-B-32")
    prompts, owner = [], []
    for theme, labels in THEMES.items():
        for label in labels:
            prompts.append(f"a photo of {label}")
            owner.append(theme)
    text = model.encode(prompts, normalize_embeddings=True)
    return [owner[k] for k in (emb @ text.T).argmax(1)]


def build(emb: np.ndarray) -> None:
    manifest = json.loads((SEED_DIR / "seed-images.json").read_text(encoding="utf-8"))
    assert len(manifest) == len(emb), "embeddings do not match seed-images.json"
    files = [m["file"] for m in manifest]
    old = len(EXISTING_IMAGES)
    themes = label_images(emb)

    users = make_users()
    all_user_ids = EXISTING_USERS + [u["id"] for u in users]
    weights = [RNG.lognormvariate(0, 0.8) for _ in all_user_ids]
    for k, u in enumerate(users):
        if RNG.random() < 0.2:
            weights[len(EXISTING_USERS) + k] = 0.0
    age_of = {u["id"]: u["age"] for u in users}

    posts, seed_posts = [], []
    for n, group in enumerate(group_images(emb, list(range(old, len(files))))):
        author = RNG.choices(all_user_ids, weights)[0]
        max_age = min(age_of.get(author, 90 * 1440), 120 * 1440)
        theme = themes[group[0]]
        caption = RNG.choice(EXTRA_CAPTIONS) if RNG.random() < 0.15 else RNG.choice(CAPTIONS[theme])
        post = {"id": uid("post", n), "user_id": author, "caption": caption,
                "age": RNG.randint(30, max_age - 10), "images": [(uid("image", files[i]), files[i]) for i in group]}
        posts.append(post)
        seed_posts.append({"post_id": post["id"],
                           "images": [{"image_id": a, "file": b} for a, b in post["images"]]})

    by_author = {}
    for p in posts:
        by_author.setdefault(p["user_id"], []).append(p)
    for u in users:
        if by_author.get(u["id"]) and RNG.random() < 0.7:
            u["avatar"] = BASE_URL + RNG.choice(by_author[u["id"]])["images"][0][1]

    follows = set()
    popularity = [w + 0.3 for w in weights]
    for uid_ in all_user_ids:
        for target in RNG.choices(all_user_ids, popularity, k=RNG.randint(3, 25)):
            if target != uid_:
                follows.add((target, uid_))

    likes, comments = set(), []
    for p in posts:
        for liker in RNG.sample(all_user_ids, min(len(all_user_ids), int(RNG.lognormvariate(1.8, 0.9)))):
            if liker != p["user_id"]:
                likes.add((p["id"], liker, RNG.randint(1, max(2, p["age"] - 1))))
        for c in range(RNG.choices([0, 1, 2, 3, 4], [45, 25, 15, 10, 5])[0]):
            comments.append((uid("comment", f"{p['id']}:{c}"), p["id"], RNG.choice(all_user_ids),
                             RNG.choice(COMMENTS), RNG.randint(1, max(2, p["age"] - 1))))

    write_users(users, follows)
    write_posts(posts, likes, comments)
    write_old_image_urls(files[:old], [m["source"] for m in manifest[:old]])

    old_posts = {}
    for (image_id, post_id), f in zip(EXISTING_IMAGES, files[:old]):
        old_posts.setdefault(post_id, []).append({"image_id": image_id, "file": f})
    seed_posts = [{"post_id": k, "images": v} for k, v in old_posts.items()] + seed_posts
    (SEED_DIR / "seed-posts.json").write_text(json.dumps(seed_posts, indent=1), encoding="utf-8")

    sizes = [len(p["images"]) for p in posts]
    posters = sum(1 for u in all_user_ids if u in by_author)
    print(f"{len(users)} users, {len(follows)} follows, {len(posts)} posts "
          f"(sizes {[sizes.count(s) for s in GROUP_SIZES]}), {posters} users with posts, "
          f"{sum(sizes)} images, {len(likes)} likes, {len(comments)} comments")


def write_users(users: list[dict], follows: set) -> None:
    rows = ",\n".join(
        f"  ({q(u['id'])}, {q(u['name'])}, {q(u['bio'])}, {q(u['email'])}, {q(u['avatar'])}, "
        f"crypt('password123', gen_salt('bf')), {ago(u['age'])}, {ago(u['age'])})" for u in users)
    frows = ",\n".join(f"  ({q(a)}, {q(b)}, {ago(RNG.randint(60, 20 * 1440))})" for a, b in sorted(follows))
    sql = ("-- Generated by search-service/seed/build_seed.py. Do not edit by hand.\n"
           "CREATE EXTENSION IF NOT EXISTS pgcrypto;\n\n"
           "INSERT INTO users (id, name, bio, email, image_url, password, created_at, updated_at) VALUES\n"
           f"{rows}\nON CONFLICT DO NOTHING;\n\n"
           f"INSERT INTO followers (user_id, follower_id, created_at) VALUES\n{frows}\nON CONFLICT DO NOTHING;\n")
    (USER_MIGRATIONS / "00003_seed_bulk_users.up.sql").write_text(sql, encoding="utf-8")


def write_posts(posts: list[dict], likes: set, comments: list) -> None:
    prows = ",\n".join(f"  ({q(p['id'])}, {q(p['caption'])}, {q(p['user_id'])}, {ago(p['age'])}, {ago(p['age'])})"
                       for p in posts)
    irows = ",\n".join(f"  ({q(i)}, {q(p['id'])}, {q(BASE_URL + f)}, {ago(p['age'])})"
                       for p in posts for i, f in p["images"])
    lrows = ",\n".join(f"  ({q(p)}, {q(u)}, {ago(m)})" for p, u, m in sorted(likes))
    crows = ",\n".join(f"  ({q(i)}, {q(p)}, {q(u)}, {q(t)}, {ago(m)})" for i, p, u, t, m in comments)
    sql = ("-- Generated by search-service/seed/build_seed.py. Do not edit by hand.\n"
           "-- User ids match the user-service 00002 and 00003 seeds.\n\n"
           f"INSERT INTO posts (id, caption, user_id, created_at, updated_at) VALUES\n{prows}\nON CONFLICT DO NOTHING;\n\n"
           f"INSERT INTO post_images (id, post_id, image_url, created_at) VALUES\n{irows}\nON CONFLICT DO NOTHING;\n\n"
           f"INSERT INTO likes (post_id, user_id, created_at) VALUES\n{lrows}\nON CONFLICT DO NOTHING;\n\n"
           f"INSERT INTO comments (id, post_id, user_id, content, created_at) VALUES\n{crows}\nON CONFLICT DO NOTHING;\n")
    (POST_MIGRATIONS / "00005_seed_bulk_posts.up.sql").write_text(sql, encoding="utf-8")


def write_old_image_urls(files: list[str], sources: list[str]) -> None:
    path = POST_MIGRATIONS / "00002_seed_mock_data.up.sql"
    sql = path.read_text(encoding="utf-8")
    for f, src in zip(files, sources):
        sql = sql.replace(src, BASE_URL + f)
    path.write_text(sql, encoding="utf-8")


if __name__ == "__main__":
    build(np.load(sys.argv[1]))
