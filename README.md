# NOVA CODE — mobile starter

This is a real, runnable Expo + Express starter for an AI coding-agent mobile app.
It is **not** a clone of Claude Code and does not yet have unrestricted computer/terminal
control. It provides a mobile agent UI, secure server-side model access, and a small,
workspace-scoped tool loop for listing, reading, and writing project files.

## Requirements
- Node.js 20+
- Expo Go on an iPhone, or an iOS simulator
- An Anthropic API key (billing may apply; get a parent/guardian's help if needed)

## 1. Start the backend
```bash
cd server
cp .env.example .env
# Put your API key in .env. Never put it in the mobile app.
npm install
npm run dev
```
For a physical iPhone, set `EXPO_PUBLIC_API_URL` to your computer's LAN IP, e.g.
`http://192.168.0.10:8787`. The phone and computer should be on the same Wi-Fi.

## 2. Start the mobile app
In a second terminal:
```bash
cd app
npm install
# Set EXPO_PUBLIC_API_URL in app/.env to your backend address
npx expo start
```
Scan the QR code with Expo Go.

## Current capabilities
- Chat-style agent interface
- Select a workspace folder using the system document picker
- Ask the model to inspect files and make scoped edits
- Server-side API key handling
- Tool loop with list_files, read_file, write_file
- File edits are restricted to the configured workspace root

## Important limitations
- This is a starter, not a production-ready autonomous coding environment.
- iOS does not provide a normal desktop terminal. Arbitrary shell execution is intentionally
  not included. A later version can connect to a trusted remote development machine/container
  with explicit user approval and command allowlists.
- The mobile app cannot safely grant the model unrestricted access to the phone.
- Add authentication, rate limits, audit logs, backups, and stronger sandboxing before
  exposing the backend to the public internet.
