# Hermes Side Panel

A desktop side-panel client for Hermes Agent, built with Tauri, React, TypeScript, and Tailwind. It is tuned for a Hyprland workflow: press a shortcut, slide in a local AI assistant, ask, copy, hide, and keep working.

## Highlights

- Tauri desktop shell with a lightweight React UI
- Local Hermes Agent API connection through a Tauri backend command
- Markdown, code block, and LaTeX rendering
- Syntax highlighting and copy buttons for messages/code
- Assistant-style threaded chat layout
- Hyprland slide-in overlay behavior
- Click-outside hide behavior
- XWayland fallback and compositor flags for NVIDIA/Wayland stability

## Tech Stack

- Tauri 2
- React
- TypeScript
- Vite
- Tailwind CSS
- assistant-ui
- KaTeX
- Highlight.js

## Run Locally

```bash
npm install
npm run build
npm run tauri -- build
```

For development:

```bash
npm run dev
```

## Hyprland Usage

The local toggle script is designed around:

```text
Super + W
```

Manual launch:

```bash
~/.local/bin/hermes-panel-toggle
```

Optional sizing overrides:

```bash
export HERMES_PANEL_WIDTH=560
export HERMES_PANEL_TOP=52
```

## Project Structure

```text
src/          React UI, Hermes API adapter, markdown rendering
src-tauri/    Tauri desktop backend and app configuration
hyprland/     Hyprland integration notes/scripts
scripts/      Local helper scripts
```

## Notes

This was built as a local productivity tool rather than a generic SaaS app. The current setup expects a running Hermes Agent API server and a Linux/Hyprland desktop environment.
