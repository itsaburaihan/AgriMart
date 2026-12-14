from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")
    DATABASE_URL: str = "sqlite:///./agrimart.db"
    SECRET_KEY: str = "change-me-to-a-long-random-secret"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    # Comma-separated, e.g. "http://localhost:3000,https://agrimart.vercel.app"
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    # Cloud deploy only: create seller + sample products on startup
    # (no shell access to run scripts/seed_demo.py there).
    AUTO_SEED: bool = False
    # Cloud MySQL (e.g. TiDB Cloud) requires a TLS connection.
    DB_SSL: bool = False

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def database_url(self) -> str:
        # This project uses XAMPP MySQL only (no PostgreSQL).
        # XAMPP MySQL: mysql://root:@localhost:3306/agrimart
        # SQLAlchemy needs the mysql+pymysql:// driver prefix.
        url = self.DATABASE_URL
        if url.startswith("mysql://"):
            url = url.replace("mysql://", "mysql+pymysql://", 1)
        return url


settings = Settings()
