from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, SessionLocal, engine, ensure_user_columns_nullable
from .routers import auth, cart, orders, products, users


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_user_columns_nullable()
    if settings.AUTO_SEED:
        from .seed import seed_demo_data

        db = SessionLocal()
        try:
            print(seed_demo_data(db))
        finally:
            db.close()
    yield


app = FastAPI(title="AgriMart API", version="0.1.0", lifespan=lifespan)

# CORS - without this, a frontend on Vercel (a different origin)
# cannot call this API at all. Set CORS_ORIGINS in .env to your
# Vercel URL when deployed.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(products.router)
app.include_router(cart.router)
app.include_router(orders.router)


@app.get("/health")
def health():
    return {"status": "ok", "app": "AgriMart API"}
