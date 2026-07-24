"""Blueprint registration."""

from flask import Flask

from .main import main_bp
from .api import api_bp


def register_blueprints(app: Flask) -> None:
    """Attach all blueprints to the app."""
    app.register_blueprint(main_bp)
    app.register_blueprint(api_bp, url_prefix="/api")
