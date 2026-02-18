import os

# Internal metadata database
SQLALCHEMY_DATABASE_URI = os.getenv("SQLALCHEMY_DATABASE_URI")
SECRET_KEY = os.getenv("SUPERSET_SECRET_KEY")

# Enable Jinja2 templating in SQL Lab (e.g. {{ filter_values() }})
FEATURE_FLAGS = {
    "ENABLE_TEMPLATE_PROCESSING": True,
}

# Extended timeouts for Athena (queries can be slow)
SUPERSET_WEBSERVER_TIMEOUT = 300
SQLLAB_TIMEOUT = 300
SUPERSET_DASHBOARD_PERIODICAL_REFRESH_LIMIT = 0
