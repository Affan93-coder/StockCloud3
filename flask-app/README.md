# Flask App

A lightweight Flask starter template.

## Structure

```
flask-app/
├── app/
│   ├── __init__.py          # App factory (create_app)
│   ├── config.py            # Dev / Test / Production config classes
│   ├── routes/
│   │   ├── __init__.py      # Blueprint registration
│   │   ├── main.py          # HTML routes (/)
│   │   └── api.py           # JSON API routes (/api)
│   ├── templates/           # Jinja2 HTML templates
│   └── static/css/          # Stylesheets
├── run.py                   # Dev server entry point
├── requirements.txt
└── .env.example
```

## Running locally

```bash
cd flask-app
cp .env.example .env          # copy environment variables
pip install -r requirements.txt
python run.py                 # starts on port 5001
```

## API Endpoints

| Method | Path          | Description     |
|--------|---------------|-----------------|
| GET    | /api/health   | Health check    |
| GET    | /api/items    | List items      |
| POST   | /api/items    | Create item     |
| GET    | /api/items/1  | Get item by ID  |

## Production

```bash
gunicorn "app:create_app('production')" --bind 0.0.0.0:8000
```
