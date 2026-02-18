import os

# Configurações de Banco de Dados Interno
SQLALCHEMY_DATABASE_URI = os.getenv("SQLALCHEMY_DATABASE_URI")
SECRET_KEY = os.getenv("SUPERSET_SECRET_KEY")

# Habilita funções extras (como variáveis no SQL)
FEATURE_FLAGS = {
    "ENABLE_TEMPLATE_PROCESSING": True,
}

# Timeouts estendidos para o Athena (fundamental!)
SUPERSET_WEBSERVER_TIMEOUT = 300
SQLLAB_TIMEOUT = 300
SUPERSET_DASHBOARD_PERIODICAL_REFRESH_LIMIT = 0

# Isso ajuda o Superset a encontrar os drivers instalados via pip
ADDITIONAL_MODULE_NAMES = ["pyathena"]
