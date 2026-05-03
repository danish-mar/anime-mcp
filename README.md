# Anime MCP Server
# 🌸 Anime MCP (Model Context Protocol)

A production-ready Anime discovery and streaming MCP server. Ported from `ani-cli` logic and enriched with **Anilist** metadata. Features a built-in **Control Center Dashboard** with an interactive playground and embedded HLS video player.

## ✨ Features

- **MCP Integration**: Exposes `search_anime`, `get_episodes`, and `get_episode_sources` tools to any AI model.
- **Rich Metadata**: Powered by Anilist, providing thumbnails, descriptions, genres, and community scores.
- **Interactive Playground**: A full WebUI dashboard to search, browse episodes, and stream anime directly in your browser.
- **HLS/MP4 Streaming**: Built-in support for multiple providers with resolution selection and native HLS playback via `hls.js`.
- **Sub/Dub/Raw Support**: Full support for all translation modes across both MCP and WebUI.
- **Secure**: Protected by session-based authentication.

## 🚀 Quick Start

### 1. Installation
```bash
npm install
```

### 2. Configuration
Copy `.env.example` to `.env` and configure your settings:
```bash
cp .env.example .env
- Health check: `http://127.0.0.1:8080/health`
- WebUI dashboard: `http://127.0.0.1:8080/dashboard`

## Environment Setup

Update `.env` with at least:

```bash
WEBUI_PASSWORD=your-password
WEBUI_SESSION_SECRET=your-session-secret
```

Available variables:

```bash
HOST=127.0.0.1
PORT=8080
MCP_ENDPOINT=/mcp
WEBUI_TITLE=Anime MCP Control Center
WEBUI_PASSWORD=change-me
WEBUI_SESSION_SECRET=replace-this-session-secret
```

## Scripts

```bash
npm run dev
npm run start
npm run build
npm run check
```

## 🐳 Docker

### Docker Compose (Recommended)
Create a `docker-compose.yml` file and run:
```yaml
services:
  anime-mcp:
    image: ghcr.io/danish-mar/anime-mcp:latest
    container_name: anime-mcp
    restart: unless-stopped
    ports:
      - "6756:8080"
    environment:
      - HOST=0.0.0.0
      - PORT=8080
      - WEBUI_PASSWORD=your-secure-password
      - WEBUI_SESSION_SECRET=your-secret-key
```
Then run:
```bash
docker compose up -d
```

### Docker CLI
Build the image:
```bash
docker build -t anime-mcp .
```

Run it:
```bash
docker run --rm \
  -p 8080:8080 \
  -e HOST=0.0.0.0 \
  -e PORT=8080 \
  -e WEBUI_PASSWORD=your-password \
  -e WEBUI_SESSION_SECRET=your-session-secret \
  anime-mcp
```

Then open:

- MCP endpoint: `http://127.0.0.1:8080/mcp`
- Health check: `http://127.0.0.1:8080/health`
- WebUI dashboard: `http://127.0.0.1:8080/dashboard`

## Project Structure

```text
src/
  config.ts
  index.ts
  server.ts
  lib/
  state/
  tools/
  webui/
views/
  base.ejs
  index.ejs
  login.ejs
  settings.ejs
```

## Included Example Tools

- `add`: add two numbers together
- `echo`: echo back a message

## Notes

- `.env` is ignored by git; use `.env.example` as the shareable template.
- The WebUI settings panel updates runtime state for the current process and does not rewrite `.env`.
- This project is an MCP server for Anime integration.
