"""Hermes Agent WebUI package.

This package contains the built WebUI static files for production deployment.
Install via:  pip install hermes-webui
"""

from pathlib import Path
from typing import Optional

__version__ = "1.0.0"


def get_static_dir() -> Optional[Path]:
    """Return the absolute path to the built static assets directory.

    Returns None if the static/ directory is empty (frontend not built).
    This is the same directory that ``api_server.py`` discovers via
    ``import hermes_webui`` in production mode.
    """
    static = Path(__file__).parent / "static"
    if static.is_dir() and any(static.iterdir()):
        return static.resolve()
    return None
