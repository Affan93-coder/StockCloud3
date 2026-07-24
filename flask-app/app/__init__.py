"""Flask application factory."""

import os
from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv

from .config import config_by_name
from .routes import register_blueprints


def create_app(config_name: str | None = None) -> Flask:
    """Create and configure the Flask application."""
    load_dotenv()

    if config_name is None:
        config_name = os.getenv("FLASK_ENV", "development")

    app = Flask(__name__, template_folder="templates", static_folder="static")
    app.config.from_object(config_by_name[config_name])

    CORS(app)
    register_blueprints(app)

    return app
