"""Main (HTML) routes."""

from flask import Blueprint, render_template

main_bp = Blueprint("main", __name__)


@main_bp.route("/")
def index():
    """Home page."""
    return render_template("index.html", title="Flask App")


@main_bp.route("/about")
def about():
    """About page."""
    return render_template("about.html", title="About")
