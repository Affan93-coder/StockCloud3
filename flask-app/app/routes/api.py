"""JSON API routes (mounted at /api)."""

from flask import Blueprint, jsonify, request

api_bp = Blueprint("api", __name__)


@api_bp.route("/health")
def health():
    """Health check endpoint."""
    return jsonify({"status": "ok"})


@api_bp.route("/items", methods=["GET"])
def list_items():
    """Return a list of items (replace with real DB query)."""
    items = [
        {"id": 1, "name": "Item One"},
        {"id": 2, "name": "Item Two"},
    ]
    return jsonify({"items": items, "total": len(items)})


@api_bp.route("/items", methods=["POST"])
def create_item():
    """Create a new item (replace with real DB insert)."""
    data = request.get_json(silent=True) or {}
    name = data.get("name", "").strip()

    if not name:
        return jsonify({"error": "name is required"}), 400

    # TODO: persist to database
    new_item = {"id": 3, "name": name}
    return jsonify(new_item), 201


@api_bp.route("/items/<int:item_id>", methods=["GET"])
def get_item(item_id: int):
    """Fetch a single item by ID."""
    # TODO: replace with real DB lookup
    if item_id not in (1, 2):
        return jsonify({"error": "not found"}), 404
    return jsonify({"id": item_id, "name": f"Item {item_id}"})
