"""
WSGI config for myPoint backend.
"""
import os
from pathlib import Path

from dotenv import load_dotenv
from django.core.wsgi import get_wsgi_application

_env = Path(__file__).resolve().parent.parent / '.env'
load_dotenv(dotenv_path=_env)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')

application = get_wsgi_application()
