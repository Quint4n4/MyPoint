"""
Development settings for myPoint backend.
Siempre usa PostgreSQL (configuración en base.py).
"""
from .base import *

DEBUG = True

# Email único por tenant (unique_together); el backend lo respeta.
SILENCED_SYSTEM_CHECKS = ['auth.W004']

CORS_ALLOW_ALL_ORIGINS = True  # Solo en desarrollo
