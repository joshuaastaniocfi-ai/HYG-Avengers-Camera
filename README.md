# Avengers Doomsday Camera — Custom Frame Studio (MERN)

A full-stack **MERN** (MongoDB, Express, React, Node.js) camera web application where an **Admin** can upload custom **Portrait** and **Landscape** photo frames, and users on the **Camera** page can preview those frames live over their webcam and capture/download composited PNG photos.

## Features

- **Camera Studio (`/`)**:
  - Live webcam feed via `getUserMedia` (with front/back camera flip, mirror toggle, and 3s/5s shutter countdown).
  - Fallback "Upload Photo to Test" mode if a device has no webcam.
  - Real-time **Custom Frames** sidebar synced with frames uploaded by the Admin.
  - Filter frames by **All**, **Portrait**, or **Landscape** — the viewfinder automatically adapts to the selected frame's orientation & aspect ratio.
  - High-resolution HTML5 Canvas compositing (merges camera shot + selected frame overlay into a downloadable PNG) + session gallery strip.

- **Admin Portal (`/admin`)**:
  - Protected by passcode login (`JWT`).
  - Upload transparent `PNG`, `WebP`, or `SVG` frames with title, orientation (`portrait` / `landscape`), and category.
  - Toggle frame visibility (`Show` / `Hide`), switch orientation, or delete frames.

## Running Locally

### 1. Start the Backend (`server`)
```powershell
cd server
npm install
npm run dev
```
By default, the server runs on `http://localhost:5000`, connects to `mongodb://127.0.0.1:27017/avengers_doomsday_camera`, and uses admin passcode `doomsday2026` (configured in `server/.env`).

### 2. Start the Frontend (`client`)
```powershell
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
