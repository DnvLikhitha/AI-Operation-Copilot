from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    supabase_url: str = "https://mgzjvylukysosltlufbs.supabase.co"
    supabase_key: str = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1nemp2eWx1a3lzb3NsdGx1ZmJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwNTgxODIsImV4cCI6MjA4NjYzNDE4Mn0.mZJJoOzv0SjlTcNMvP0vDQrJgVJfOAEvEE88SotnnCw"
    frontend_url: str = "http://localhost:5173"

    class Config:
        env_file = ".env"


@lru_cache()
def get_settings():
    return Settings()


settings = get_settings()
