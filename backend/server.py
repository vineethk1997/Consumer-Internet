from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from passlib.context import CryptContext
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
from jose import jwt, JWTError
from emergentintegrations.llm.chat import LlmChat, UserMessage
import os
import logging
from pathlib import Path
import uuid
from datetime import datetime, timezone, timedelta
import json
import re


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI()
api_router = APIRouter(prefix="/api")

security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

JWT_SECRET = os.environ.get("JWT_SECRET", "dev_reader_secret")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

GENRES = ["Philosophy", "Fiction", "Psychology", "Law"]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return pwd_context.verify(password, hashed_password)


def create_access_token(subject: str, email: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {"sub": subject, "email": email, "exp": expire}
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token") from exc

    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user


def normalize_ai_response(text: str) -> dict:
    try:
        json_match = re.search(r"\{.*\}", text, re.DOTALL)
        if json_match:
            return json.loads(json_match.group(0))
        return json.loads(text)
    except Exception:
        lines = [line.strip() for line in text.split("\n") if line.strip()]
        summary = lines[0] if lines else ""
        questions = []
        for line in lines[1:]:
            question = re.sub(r"^\d+\.\s*", "", line)
            if question:
                questions.append(question)
        return {"summary": summary, "questions": questions[:3]}


async def generate_ai_content(title: str, author: str) -> dict:
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="AI key not configured")
    chat = LlmChat(
        api_key=api_key,
        session_id=str(uuid.uuid4()),
        system_message=(
            "Return JSON with keys 'summary' and 'questions' (array of exactly 3 strings). "
            "Return only valid JSON."
        ),
    ).with_model("openai", "gpt-4o")
    prompt = (
        f"Generate a concise 120-word summary of the book {title} by {author}.\n"
        "Then generate exactly 3 thoughtful discussion questions that encourage debate."
    )
    response = await chat.send_message(UserMessage(text=prompt))
    if isinstance(response, dict):
        text = response.get("response") or response.get("text") or json.dumps(response)
    else:
        text = str(response)
    data = normalize_ai_response(text)
    summary = str(data.get("summary", "")).strip()
    questions = data.get("questions", [])
    questions = [str(q).strip() for q in questions if str(q).strip()]
    if len(questions) < 3:
        questions = (questions + ["What themes stand out most?", "Which character challenges your beliefs?", "What does the author get wrong?"])[:3]
    return {"summary": summary, "questions": questions}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: dict


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserPublic(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    email: EmailStr
    name: str
    created_at: str


class BookCreate(BaseModel):
    title: str
    author: str
    genre: str


class BookOut(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    title: str
    author: str
    genre: str
    ai_summary: str
    ai_questions: List[str]
    created_by: str
    created_at: str


class PostCreate(BaseModel):
    content: str


class PostUpdate(BaseModel):
    content: str


class PostOut(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    book_id: str
    user_id: str
    user_name: str
    content: str
    created_at: str
    updated_at: Optional[str] = None
    upvotes_count: int
    downvotes_count: int
    vote_score: int


class VoteRequest(BaseModel):
    value: int = Field(..., ge=-1, le=1)


@api_router.get("/")
async def root():
    return {"message": "ReaderDebate API"}


@api_router.post("/auth/register", response_model=TokenResponse)
async def register_user(payload: UserCreate):
    existing = await db.users.find_one({"email": payload.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": payload.email.lower(),
        "name": payload.name.strip(),
        "password_hash": hash_password(payload.password),
        "created_at": now_iso(),
    }
    await db.users.insert_one(user_doc)
    token = create_access_token(user_id, user_doc["email"])
    user_public = UserPublic(**user_doc).model_dump()
    return TokenResponse(access_token=token, token_type="bearer", user=user_public)


@api_router.post("/auth/login", response_model=TokenResponse)
async def login_user(payload: UserLogin):
    user = await db.users.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token(user["id"], user["email"])
    user_public = UserPublic(**{**user, "created_at": user.get("created_at", now_iso())}).model_dump()
    return TokenResponse(access_token=token, token_type="bearer", user=user_public)


@api_router.get("/users/me", response_model=UserPublic)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserPublic(**current_user)


@api_router.get("/users/me/posts")
async def get_my_posts(current_user: dict = Depends(get_current_user)):
    posts = await db.posts.find({"user_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    book_ids = list({post["book_id"] for post in posts})
    books = await db.books.find({"id": {"$in": book_ids}}, {"_id": 0}).to_list(200)
    book_map = {book["id"]: book for book in books}
    for post in posts:
        book = book_map.get(post["book_id"], {})
        post["book_title"] = book.get("title", "")
        post["book_genre"] = book.get("genre", "")
    return posts


@api_router.get("/genres")
async def get_genres():
    return {"genres": GENRES}


@api_router.get("/books", response_model=List[BookOut])
async def list_books(genre: Optional[str] = None):
    filters = {}
    if genre:
        filters["genre"] = genre
    books = await db.books.find(filters, {"_id": 0}).sort("created_at", -1).to_list(200)
    return books


@api_router.get("/books/{book_id}", response_model=BookOut)
async def get_book(book_id: str):
    book = await db.books.find_one({"id": book_id}, {"_id": 0})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


@api_router.post("/books", response_model=BookOut)
async def create_book(payload: BookCreate, current_user: dict = Depends(get_current_user)):
    if payload.genre not in GENRES:
        raise HTTPException(status_code=400, detail="Invalid genre")
    title = payload.title.strip()
    author = payload.author.strip()
    if not title or not author:
        raise HTTPException(status_code=400, detail="Title and author required")
    ai_payload = await generate_ai_content(title, author)
    book_id = str(uuid.uuid4())
    book_doc = {
        "id": book_id,
        "title": title,
        "author": author,
        "genre": payload.genre,
        "ai_summary": ai_payload.get("summary", ""),
        "ai_questions": ai_payload.get("questions", []),
        "created_by": current_user["id"],
        "created_at": now_iso(),
    }
    await db.books.insert_one(book_doc)
    return BookOut(**book_doc)


@api_router.get("/books/{book_id}/posts", response_model=List[PostOut])
async def list_book_posts(book_id: str):
    posts = await db.posts.find({"book_id": book_id}, {"_id": 0}).sort("vote_score", -1).to_list(500)
    return posts


@api_router.post("/books/{book_id}/posts", response_model=PostOut)
async def create_post(book_id: str, payload: PostCreate, current_user: dict = Depends(get_current_user)):
    book = await db.books.find_one({"id": book_id}, {"_id": 0})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Post content required")
    post_id = str(uuid.uuid4())
    post_doc = {
        "id": post_id,
        "book_id": book_id,
        "user_id": current_user["id"],
        "user_name": current_user.get("name", "Reader"),
        "content": payload.content.strip(),
        "created_at": now_iso(),
        "updated_at": None,
        "upvotes_count": 0,
        "downvotes_count": 0,
        "vote_score": 0,
    }
    await db.posts.insert_one(post_doc)
    return PostOut(**post_doc)


@api_router.patch("/posts/{post_id}", response_model=PostOut)
async def update_post(post_id: str, payload: PostUpdate, current_user: dict = Depends(get_current_user)):
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not allowed")
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Post content required")
    updated = {
        "$set": {
            "content": payload.content.strip(),
            "updated_at": now_iso(),
        }
    }
    await db.posts.update_one({"id": post_id}, updated)
    post.update({"content": payload.content.strip(), "updated_at": updated["$set"]["updated_at"]})
    return PostOut(**post)


@api_router.post("/posts/{post_id}/vote")
async def vote_post(post_id: str, payload: VoteRequest, current_user: dict = Depends(get_current_user)):
    if payload.value not in [1, -1]:
        raise HTTPException(status_code=400, detail="Vote must be 1 or -1")
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    existing = await db.votes.find_one({"post_id": post_id, "user_id": current_user["id"]}, {"_id": 0})
    upvotes = post.get("upvotes_count", 0)
    downvotes = post.get("downvotes_count", 0)
    if existing:
        if existing["value"] == payload.value:
            return {
                "upvotes_count": upvotes,
                "downvotes_count": downvotes,
                "vote_score": post.get("vote_score", 0),
                "user_vote": existing["value"],
            }
        if existing["value"] == 1:
            upvotes = max(upvotes - 1, 0)
        else:
            downvotes = max(downvotes - 1, 0)
        await db.votes.update_one(
            {"post_id": post_id, "user_id": current_user["id"]},
            {"$set": {"value": payload.value, "updated_at": now_iso()}},
        )
    else:
        await db.votes.insert_one(
            {
                "id": str(uuid.uuid4()),
                "post_id": post_id,
                "user_id": current_user["id"],
                "value": payload.value,
                "created_at": now_iso(),
            }
        )
    if payload.value == 1:
        upvotes += 1
    else:
        downvotes += 1
    vote_score = upvotes - downvotes
    await db.posts.update_one(
        {"id": post_id},
        {"$set": {"upvotes_count": upvotes, "downvotes_count": downvotes, "vote_score": vote_score}},
    )
    return {
        "upvotes_count": upvotes,
        "downvotes_count": downvotes,
        "vote_score": vote_score,
        "user_vote": payload.value,
    }


@api_router.get("/feed")
async def get_feed(genre: Optional[str] = None):
    book_filter = {}
    if genre:
        book_filter["genre"] = genre
    books = await db.books.find(book_filter, {"_id": 0}).to_list(500)
    book_map = {book["id"]: book for book in books}
    book_ids = list(book_map.keys())
    if genre and not book_ids:
        return []
    post_filter = {"book_id": {"$in": book_ids}} if book_ids else {}
    posts = await db.posts.find(post_filter, {"_id": 0}).sort("vote_score", -1).to_list(500)
    enriched = []
    for post in posts:
        book = book_map.get(post["book_id"], {})
        enriched.append(
            {
                **post,
                "book_title": book.get("title", ""),
                "book_author": book.get("author", ""),
                "book_genre": book.get("genre", ""),
            }
        )
    return enriched


async def seed_data():
    if await db.users.count_documents({}) > 0:
        return
    demo_user_id = str(uuid.uuid4())
    sage_user_id = str(uuid.uuid4())
    demo_user = {
        "id": demo_user_id,
        "email": "demo@reader.com",
        "name": "Demo Reader",
        "password_hash": hash_password("password123"),
        "created_at": now_iso(),
    }
    sage_user = {
        "id": sage_user_id,
        "email": "sage@reader.com",
        "name": "Sage Critic",
        "password_hash": hash_password("password123"),
        "created_at": now_iso(),
    }
    await db.users.insert_many([demo_user, sage_user])

    books = [
        {
            "id": str(uuid.uuid4()),
            "title": "The Republic",
            "author": "Plato",
            "genre": "Philosophy",
            "ai_summary": "A foundational dialogue where Plato explores justice, the ideal state, and the education of philosopher-kings. Through Socrates, the text debates whether justice is merely a social contract or a deeper harmony of the soul, while presenting the allegory of the cave and a vision of ordered civic life.",
            "ai_questions": [
                "Is Plato's ideal state compatible with individual freedom?",
                "Does the allegory of the cave still describe modern life?",
                "Can justice exist without shared moral education?",
            ],
            "created_by": demo_user_id,
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Crime and Punishment",
            "author": "Fyodor Dostoevsky",
            "genre": "Fiction",
            "ai_summary": "Dostoevsky follows Raskolnikov, a destitute student who commits murder under a theory of moral exceptionalism. The novel traces his psychological collapse and gradual confrontation with guilt, redemption, and spiritual rebirth amid the social pressures of 19th-century St. Petersburg.",
            "ai_questions": [
                "Is Raskolnikov ultimately redeemed or merely exhausted?",
                "How does poverty shape moral decision-making in the novel?",
                "Does the book argue for absolute morality or context?",
            ],
            "created_by": sage_user_id,
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Thinking, Fast and Slow",
            "author": "Daniel Kahneman",
            "genre": "Psychology",
            "ai_summary": "Kahneman contrasts the fast, intuitive System 1 with the slow, deliberate System 2. He shows how cognitive biases, heuristics, and overconfidence distort judgment in everyday decisions, reshaping how we understand rationality and choice.",
            "ai_questions": [
                "Which biases are most dangerous in public policy?",
                "Can System 2 ever fully control System 1?",
                "Does awareness of bias change behavior?",
            ],
            "created_by": demo_user_id,
            "created_at": now_iso(),
        },
    ]
    await db.books.insert_many(books)

    posts = [
        {
            "id": str(uuid.uuid4()),
            "book_id": books[0]["id"],
            "user_id": demo_user_id,
            "user_name": demo_user["name"],
            "content": "Plato's guardians feel dangerously paternalistic, but maybe that is the point: a society prioritizing harmony over choice.",
            "created_at": now_iso(),
            "updated_at": None,
            "upvotes_count": 4,
            "downvotes_count": 1,
            "vote_score": 3,
        },
        {
            "id": str(uuid.uuid4()),
            "book_id": books[1]["id"],
            "user_id": sage_user_id,
            "user_name": sage_user["name"],
            "content": "Raskolnikov's theory reads like a precursor to modern startup exceptionalism: genius justifies harm.",
            "created_at": now_iso(),
            "updated_at": None,
            "upvotes_count": 6,
            "downvotes_count": 0,
            "vote_score": 6,
        },
        {
            "id": str(uuid.uuid4()),
            "book_id": books[2]["id"],
            "user_id": demo_user_id,
            "user_name": demo_user["name"],
            "content": "Kahneman is persuasive, but the line between Systems feels blurry in practice. Do we oversimplify for teaching?",
            "created_at": now_iso(),
            "updated_at": None,
            "upvotes_count": 2,
            "downvotes_count": 1,
            "vote_score": 1,
        },
    ]
    await db.posts.insert_many(posts)

    await db.votes.insert_many(
        [
            {
                "id": str(uuid.uuid4()),
                "post_id": posts[0]["id"],
                "user_id": sage_user_id,
                "value": 1,
                "created_at": now_iso(),
            },
            {
                "id": str(uuid.uuid4()),
                "post_id": posts[1]["id"],
                "user_id": demo_user_id,
                "value": 1,
                "created_at": now_iso(),
            },
        ]
    )


@app.on_event("startup")
async def startup_seed():
    await seed_data()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()