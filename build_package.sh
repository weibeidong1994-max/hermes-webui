#!/usr/bin/env bash
# Build the WebUI frontend and package it into hermes_webui/static/
#
# Usage:
#   cd webui && bash build_package.sh
#   # or from project root:
#   bash webui/build_package.sh
#
# Prerequisites: Node.js >= 18, npm

set -euo pipefail

# Determine the webui root directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "==> Installing npm dependencies..."
npm ci

echo "==> Building frontend (tsc + vite build)..."
npm run build

echo "==> Copying dist/ to hermes_webui/static/..."
STATIC_DIR="hermes_webui/static"

# Clean previous static assets
rm -rf "$STATIC_DIR"/*

# Copy built assets
cp -r dist/* "$STATIC_DIR"/

echo "==> Static assets:"
find "$STATIC_DIR" -type f | sort

echo ""
echo "==> Build complete!"
echo "    To install as a Python package:  pip install ."
echo "    To build a wheel:                pip wheel . -w dist_python/"
echo "    To run standalone:               python -m hermes_webui"
