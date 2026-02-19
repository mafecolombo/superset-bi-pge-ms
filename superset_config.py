import os

# Internal metadata database
SQLALCHEMY_DATABASE_URI = os.getenv("SQLALCHEMY_DATABASE_URI")
SECRET_KEY = os.getenv("SUPERSET_SECRET_KEY")

# Feature flags
FEATURE_FLAGS = {
    # Enable Jinja2 templating in SQL Lab (e.g. {{ filter_values() }})
    "ENABLE_TEMPLATE_PROCESSING": True,
    # Enable iframe embedding via the Embedded SDK (required for the portal)
    "EMBEDDED_SUPERSET": True,
}

# Extended timeouts for Athena (queries can be slow)
SUPERSET_WEBSERVER_TIMEOUT = 300
SQLLAB_TIMEOUT = 300
SUPERSET_DASHBOARD_PERIODICAL_REFRESH_LIMIT = 0

# Allow the portal to embed Superset dashboards in iframes.
# NOTE: In production, replace with a proper TALISMAN_CONFIG that restricts
# frame-ancestors to your portal's domain only.
TALISMAN_ENABLED = False

# Disable session-based CSRF for server-to-server API calls.
# The guest_token endpoint is already protected by JWT (Authorization: Bearer).
# NOTE: Re-enable in production with proper session/cookie handling.
WTF_CSRF_ENABLED = False

# Role assigned to guest token users — Gamma has read-only access to published dashboards.
# NOTE: In production, create a dedicated minimal-permission role instead.
GUEST_ROLE_NAME = "Gamma"

# Allow the portal's token server to call Superset's guest_token API
ENABLE_CORS = True
CORS_OPTIONS = {
    "supports_credentials": True,
    "allow_headers": ["*"],
    "resources": {"r/api/*": {"origins": "*"}},
    "origins": [
        "http://localhost:5173",  # Vite dev server
        "http://localhost:3001",  # Token server
        "http://portal:5173",    # Docker service name
    ],
}
