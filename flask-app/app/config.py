"""Application configuration classes."""

import os


class BaseConfig:
    """Shared settings for all environments."""

    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret-key")
    JSON_SORT_KEYS: bool = False
    DEBUG: bool = False
    TESTING: bool = False


class DevelopmentConfig(BaseConfig):
    """Settings for local development."""

    DEBUG = True


class TestingConfig(BaseConfig):
    """Settings for automated tests."""

    TESTING = True
    DEBUG = True


class ProductionConfig(BaseConfig):
    """Settings for production. Override SECRET_KEY via environment variable."""

    DEBUG = False


config_by_name: dict[str, type[BaseConfig]] = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}
