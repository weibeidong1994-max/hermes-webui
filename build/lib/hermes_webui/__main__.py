"""Standalone entry point for hermes-webui.

Usage:
    python -m hermes_webui

This starts the Hermes Agent API server platform which serves the WebUI.
Requires hermes-agent[messaging] to be installed.
"""

import sys


def main() -> None:
    # Check that the static assets exist
    from hermes_webui import get_static_dir

    static_dir = get_static_dir()
    if static_dir is None:
        print(
            "Error: WebUI static assets not found.\n"
            "Run build_package.sh first to build the frontend.",
            file=sys.stderr,
        )
        sys.exit(1)

    # Try to launch the api_server platform via hermes-agent
    try:
        from gateway.platforms.api_server import check_api_server_requirements
    except ImportError:
        print(
            "Error: hermes-agent is not installed.\n"
            "Install it with:  pip install 'hermes-webui[standalone]'\n"
            "Or separately:    pip install 'hermes-agent[messaging]'",
            file=sys.stderr,
        )
        sys.exit(1)

    if not check_api_server_requirements():
        print(
            "Error: aiohttp is not installed.\n"
            "Install it with:  pip install 'hermes-agent[messaging]'",
            file=sys.stderr,
        )
        sys.exit(1)

    # Delegate to the hermes CLI entry point with --platform api_server
    print("Starting Hermes Agent API Server with WebUI...")
    print(f"Static assets: {static_dir}")
    print()

    try:
        from hermes_cli.main import main as hermes_main
    except ImportError:
        print(
            "Error: hermes-cli is not installed.\n"
            "Install it with:  pip install 'hermes-agent[messaging]'",
            file=sys.stderr,
        )
        sys.exit(1)

    # Inject --platform api_server into sys.argv and delegate
    original_argv = sys.argv[:]
    sys.argv = ["hermes", "--platform", "api_server"]
    try:
        hermes_main()
    finally:
        sys.argv = original_argv


if __name__ == "__main__":
    main()
