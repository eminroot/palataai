<h1 align="center">
  <img src="public/favicon.svg" width="44" alt="" valign="middle" />&nbsp;Palata
</h1>

<p align="center">
  <b>Know the moment a patient needs you.</b><br />
  Palata turns the cameras a hospital already has into a fall-alarm for every bed.<br />
  The camera sees the fall, the server alerts every nurse on the ward, and the ward sees who is going.
</p>

<p align="center">
  <a href="http://173.212.195.158"><img src="https://img.shields.io/badge/prototype-live-2ea44f?style=for-the-badge" alt="Prototype live" /></a>
  <a href="https://drive.google.com/file/d/1Dj7QuQ8bqnMZM_T2MrOd0yjik6JA0Fv-/view?usp=drive_link"><img src="https://img.shields.io/badge/video-36_seconds-e5484d?style=for-the-badge&logo=googledrive&logoColor=white" alt="Video, 36 seconds" /></a>
  <img src="https://img.shields.io/badge/languages-AZ_%7C_EN-1667e8?style=for-the-badge" alt="Azerbaijani and English" />
  <img src="https://img.shields.io/badge/status-prototype-orange?style=for-the-badge" alt="Status: prototype" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Radix_UI-shadcn-161618?logo=radixui&logoColor=white" alt="Radix UI" />
  <img src="https://img.shields.io/badge/Framer_Motion-12-0055FF?logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/Lucide-icons-F56565?logo=lucide&logoColor=white" alt="Lucide icons" />
  <br />
  <img src="https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white" alt="Node.js 22" />
  <img src="https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/Server--Sent_Events-live_alerts-1667e8" alt="Server-Sent Events" />
  <img src="https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo_Router-navigation-000020?logo=expo&logoColor=white" alt="Expo Router" />
  <br />
  <img src="https://img.shields.io/badge/Docker-container-2496ED?logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/nginx-reverse_proxy-009639?logo=nginx&logoColor=white" alt="nginx" />
  <img src="https://img.shields.io/badge/Ubuntu-24.04-E95420?logo=ubuntu&logoColor=white" alt="Ubuntu 24.04" />
  <img src="https://img.shields.io/badge/Contabo-VPS-0E5AA7" alt="Contabo VPS" />
  <img src="https://img.shields.io/badge/Google_Flow-Veo_3.1-4285F4?logo=google&logoColor=white" alt="Google Flow, Veo 3.1" />
  <img src="https://img.shields.io/badge/ffmpeg-video-007808?logo=ffmpeg&logoColor=white" alt="ffmpeg" />
</p>

> [!TIP]
> **Our prototype is live:** [http://173.212.195.158](http://173.212.195.158)
>
> **Prefer to watch first?** Here is the [36-second video of the prototype](https://drive.google.com/file/d/1Dj7QuQ8bqnMZM_T2MrOd0yjik6JA0Fv-/view?usp=drive_link): a patient falls, the nurse's phone rings, she taps *On my way*, and the ward sees it.
>
> **Dear jury, you can try it right now, nothing to install.** Open the site and press **Open ward**. There is no sign-in: the console opens as the nursing station of the sample Ward 3B. To see the whole loop, open **Alerts** and press **Simulate alert** while the nurse app is open on a phone (see [section 7](#7-the-nurse-app)). Every patient, room and event is fictional.

---

## Contents

1. [The problem](#1-the-problem)
2. [What Palata does](#2-what-palata-does)
3. [The fall, from camera to nurse](#3-the-fall-from-camera-to-nurse)
4. [The journeys, screen by screen](#4-the-journeys-screen-by-screen)
5. [Architecture](#5-architecture)
6. [The ward server API](#6-the-ward-server-api)
7. [The nurse app](#7-the-nurse-app)
8. [Tech stack](#8-tech-stack)
9. [Run it locally](#9-run-it-locally)
10. [Deploy](#10-deploy)
11. [Project structure](#11-project-structure)
12. [Privacy and safety](#12-privacy-and-safety)
13. [Roadmap](#13-roadmap)
14. [The promo video](#14-the-promo-video)

---

## 1. The problem

On a night shift, one nurse can look after a dozen or more elderly patients. Many of them are at high risk of falling: after hip surgery, on sedatives, confused at night. A patient who gets up alone and falls is often found only on the next round, sometimes an hour later. The longer someone lies on the floor, the worse the outcome.

Most wards already have ceiling cameras. Nobody watches them.

## 2. What Palata does

| | |
|---|---|
| **Watches every room** | Connects to the cameras the hospital already has. A model (on the hospital's own server) looks for falls, patients getting out of bed against their care plan, patients lying still too long, wandering and more. |
| **Rings the right phone** | A fall goes to **every nurse on the ward** within seconds, with the room, the bed, the patient, their fall risk and their care plan. |
| **One tap: On my way** | The first nurse to answer takes it. Everyone else, and the ward computer, sees who is going. When she is done she records what she found. |
| **One screen for the ward** | A nursing-station console: live cameras, alerts, patients and care plans, a ward plan and a shift history. |
| **Care plans, not just alarms** | Each patient's walking order, mobility, lines, allergies and medicines decide what the camera watches for. |
| **Families can look in** | A simple family view shows a relative's room live, with who is looking after them and visiting hours. |
| **Bilingual** | Azerbaijani first, English one tap away, in the console and the app. |

## 3. The fall, from camera to nurse

<p align="center">
  <img src="docs/screenshots/07-camera-room6.jpg" width="49%" alt="Room 6 camera at the moment of the fall" />
  <img src="docs/screenshots/phone-2-alert.jpg" width="20%" alt="The alert on the nurse's phone" />
  <img src="docs/screenshots/phone-3-on-my-way.jpg" width="20%" alt="The nurse answers: On my way" />
</p>

```text
 Room 6 camera            Ward server                     Nurse phones (every nurse on the ward)
 ─────────────            ───────────                     ─────────────────────────────────────
 Kamal gets up alone
 and falls          ──▶   POST /api/alerts                 ┌──────────────────────────┐
                          {kind: fall, cameraId}           │  Someone is on the floor │
                          · finds ward, bed, patient  ──▶  │  Room 6 · Bed 6          │
                          · stores the alert (SQLite)      │  Kamal H., 79 · high risk│
                          · pushes it to every listener    │  [ On my way ]           │
                                                           └────────────┬─────────────┘
 Ward computer      ◀──   alert / status (SSE)                          │ tap
 "Nurse on the way"       POST /api/alerts/:id/ack  ◀───────────────────┘
                          first nurse wins; all screens update
```

1. **03:12, Room 6.** Kamal H., 79, admitted after a fall at home, gets up alone. His care plan says he must not.
2. **The camera sees the fall.** The model reports it to the ward server: `POST /api/alerts`.
3. **The server works out who and where** from the camera: Ward 3B, Room 6, Bed 6, Kamal H. It ignores repeats of the same fall for two minutes.
4. **Every nurse phone on the ward rings.** A full-screen red alert shows the room in large type, the bed, the patient's photo and fall risk.
5. **Aynur taps "On my way".** The first answer wins; anyone who taps later is told she is already going.
6. **The ward computer updates instantly:** "Nurse on the way · Aynur H. is on the way".
7. **She closes it** with what she found ("no injury", "injured, doctor called", "false alarm"), and it goes into the shift history.

## 4. The journeys, screen by screen

The screenshots are the real web app in a laptop browser, with the sample hospital's data.

### 4.1 The nursing station

`1 Land → 2 The ward → 3 Live cameras → 4 A patient → 5 Ward plan → 6 Alerts → 7 Approved`

**1 · Land.** The landing page: "Know the moment a patient needs you." One button opens the ward.

<img src="docs/screenshots/01-landing.jpg" alt="Landing page" />

**2 · The ward.** Who is waiting, the median answer time, patients and cameras at a glance, the ward plan and every camera.

<img src="docs/screenshots/02-dashboard.jpg" alt="Ward dashboard" />

**3 · Live cameras.** Every room, with what the model sees drawn on it: skeletons, bed zones, and the alert when something happens.

<img src="docs/screenshots/03-live-cameras.jpg" alt="Live camera wall" />

**4 · A patient.** The camera, the care plan (procedure, medicines, walking order, allergies, awareness) and the notes from the team.

<img src="docs/screenshots/04-patient-care-plan.jpg" alt="Patient page with care plan" />

**5 · Ward plan.** Every room on the floor plan, coloured by what is happening in it.

<img src="docs/screenshots/05-ward-plan.jpg" alt="Ward plan" />

**6 · Alerts.** What needs someone now, how long it has waited, and who is on the way.

<img src="docs/screenshots/08-alerts.jpg" alt="Alerts page" />

**7 · Approved.** When a nurse answers on her phone, the alert changes on every ward screen.

<img src="docs/screenshots/09-alert-approved.jpg" alt="Alert answered: nurse on the way" />

### 4.2 The nurse

`1 All quiet → 2 The alert → 3 On my way`

<p align="center">
  <img src="docs/screenshots/phone-1-quiet.jpg" width="28%" alt="All quiet on Ward 3B" />
  &nbsp;
  <img src="docs/screenshots/phone-2-alert.jpg" width="28%" alt="Someone is on the floor, Room 6" />
  &nbsp;
  <img src="docs/screenshots/phone-3-on-my-way.jpg" width="28%" alt="You are on your way, with the live camera and care plan" />
</p>

### 4.3 The family

The **Family** tab shows one relative's room live, the nurse looking after them and the visiting hours. No alerts, no other rooms.

<img src="docs/screenshots/06-family-view.jpg" alt="Family view" />

## 5. Architecture

```text
┌──────────────────────── Hospital network / VPS ─────────────────────────┐
│                                                                          │
│  Cameras (RTSP / NVR)  ──▶  Fall model (edge GPU)  ──▶  POST /api/alerts │
│                                                               │          │
│  ┌──────────────────────── Docker container ────────────────────────┐    │
│  │  nginx :80                                                        │    │
│  │   ├── /            React console (static build, Vite)             │    │
│  │   ├── /video /img  camera clips, patient photos                   │    │
│  │   └── /api/*  ──▶  Node.js ward server :3210                      │    │
│  │                     ├── admissions.ts  admissions (SQLite)        │    │
│  │                     ├── roster.ts      ward, rooms, beds, patients│    │
│  │                     └── alerts.ts      alerts (SQLite) + SSE hub  │    │
│  └───────────────────────────────────────────────────────────────────┘    │
│             ▲ SSE (live)                         ▲ HTTP (every 2 s)       │
│     Ward computers (browser)              Nurse phones (Expo app)         │
└──────────────────────────────────────────────────────────────────────────┘
```

* **One server, no cloud.** The ward server is a small Node.js program with no dependencies beyond Node itself (`node:http`, `node:sqlite`). In development it runs inside Vite as middleware; in production it runs next to nginx in one container.
* **The ward computer listens live** over Server-Sent Events, so an answer from a phone appears instantly.
* **The phone asks every two seconds.** On hospital Wi-Fi that is quick, simple and works in Expo Go without push credentials.
* **Video never leaves the building.** Only alerts and the ward's text data cross the network; clips are served from the same server.

## 6. The ward server API

| Method | Path | What it does |
|---|---|---|
| `GET` | `/api/ward` | Wards, rooms, beds, cameras, patients (care plans already in words) and the outcomes a nurse can choose |
| `GET` | `/api/alerts?ward=3b` | Active alerts and the last 24 hours, each with a ready-made summary |
| `GET` | `/api/alerts/stream?ward=3b` | Live stream (SSE): every new or changed alert |
| `POST` | `/api/alerts` | Raise an alert. Body: `{ kind, cameraId \| roomId, patientId?, bedId?, confidence? }` |
| `POST` | `/api/alerts/:id/ack` | "On my way". Body: `{ by }`. The first answer wins |
| `POST` | `/api/alerts/:id/resolve` | Close it. Body: `{ by, outcome, falseAlarm? }` |
| `GET` | `/api/phones` | Phones listening now, and the address to give them |
| `GET` / `POST` | `/api/admissions` | Admit a patient to a bed; list admissions |

The camera model reports a fall with one request:

```sh
curl -X POST http://173.212.195.158/api/alerts \
  -H "Content-Type: application/json" \
  -d '{"kind":"fall","cameraId":"cam-3b-06","confidence":0.94}'
```

Or, from this repository: `npm run demo:fall -- http://173.212.195.158`.

## 7. The nurse app

The nurse app lives in [`nurse-app/`](nurse-app) (Expo SDK 58, React Native, Expo Router). It uses the console's colours, typeface and wording.

* **First start:** the ward server address (already filled in), then the ward, then "Who are you?". One question per screen.
* **Alerts:** what needs someone now, with a big *On my way* button, then the last 24 hours. When nothing is waiting it says "All quiet on Ward 3B".
* **A new fall** takes over the whole screen in red, vibrates and rings (a local notification), until she answers.
* **The alert screen:** room, bed, floor, the room's live camera, and the patient's care plan: walking order, mobility, lines, allergies, medicines, notes.
* **Cameras:** every room on the ward, live, with a sideways full-screen mode.

**Try it with Expo Go:**

```sh
cd nurse-app
npm install
npx expo start          # scan the QR code with Expo Go
```

The app connects to the live server at `http://173.212.195.158` by default. Choose a ward and a nurse, keep the app open, then press **Simulate alert** on the website: the phone rings.

## 8. Tech stack

| Layer | Technology |
|---|---|
| Ward console | React 18, TypeScript, Vite 5, Tailwind CSS, Radix UI / shadcn, Framer Motion, Lucide icons, Recharts |
| Ward server | Node.js 22 (`node:http`, `node:sqlite`), Server-Sent Events |
| Nurse app | Expo SDK 58, React Native 0.88, Expo Router, expo-video, expo-notifications, AsyncStorage |
| Typeface | Plus Jakarta Sans |
| Delivery | Docker (multi-stage), nginx, Ubuntu 24.04 on a Contabo VPS |
| Promo film | Google Flow (Veo 3.1) for the nurse scenes, Playwright screen capture, ffmpeg |

## 9. Run it locally

Requires **Node.js 22.13 or newer**.

```sh
npm ci
npm run dev -- --host 0.0.0.0     # console + ward server on http://localhost:8080
```

```sh
npm run typecheck
npm run build                      # dist/ (console) and dist-server/ (ward server)
npm run preview -- --host 0.0.0.0
npm run demo:fall                  # report a fall in Room 6
```

Data is stored in SQLite under `.ward-data/` (`admissions.sqlite`, `alerts.sqlite`). Set `PALATA_DATA_DIR` to use another private directory.

## 10. Deploy

One container serves the console with nginx and runs the ward server next to it.

```sh
docker build -t palata .
docker run -d --name palata --restart unless-stopped \
  -p 127.0.0.1:8130:80 -v palata-records:/var/lib/palata palata
```

On the live server, the host's nginx forwards `http://173.212.195.158` to the container and passes the alert stream through unbuffered (`location = /api/alerts/stream { proxy_buffering off; }`).

## 11. Project structure

```text
.
├── src/                    React console
│   ├── pages/              Landing, Dashboard, Live, Alerts, Patients, WardPlan, Family, Settings …
│   ├── contexts/           WardContext (events, live state, server alerts), StationContext
│   ├── data/               the sample hospital: wards, rooms, beds, cameras, patients, care plans
│   └── components/         console kit, camera feed, ward map, tours
├── server/                 ward server
│   ├── index.ts            routes
│   ├── alerts.ts           alerts, SSE stream, ack / resolve
│   ├── roster.ts           the ward as the phone sees it
│   ├── admissions.ts       admissions
│   └── http.ts             shared helpers (CORS, body, origin checks)
├── nurse-app/              Expo app for nurses
├── public/video, public/img  camera clips and photos
├── scripts/demo-fall.mjs   plays the camera model for a demo
├── docs/screenshots/       the screenshots in this README
├── Dockerfile, nginx.conf
└── vite.config.ts
```

## 12. Privacy and safety

* **Video stays in the hospital.** Clips are processed and served on the hospital's own server.
* **Nothing about patients is stored on the phone** besides the nurse's name, ward and server address.
* **The first answer wins**, so two nurses don't both run while a third patient waits, and everyone sees who went.
* **A privacy blur** can hide faces on the console with one switch.
* **This is a prototype.** The hospital, patients, nurses and events are fictional; the camera clips stand in for live streams.

## 13. Roadmap

- [x] Ward console with live cameras, alerts, patients, care plans and ward plan
- [x] Ward server: alerts, live stream, first-answer-wins
- [x] Nurse app: full-screen fall alert, *On my way*, care plan, live cameras
- [x] Family view
- [ ] Connect the real fall model to hospital RTSP streams
- [ ] Push notifications for locked phones (installed build with FCM)
- [ ] Escalation to the charge nurse after two minutes without an answer
- [ ] Sign-in per nurse and audit log export

## 14. The promo video

[▶ Watch the 36-second video](https://drive.google.com/file/d/1Dj7QuQ8bqnMZM_T2MrOd0yjik6JA0Fv-/view?usp=drive_link)

App highlights, then one fall: the Room 6 camera, the nurse's phone, *On my way*, and the ward seeing it. The nurse scenes were generated with Google Flow (Veo 3.1); every app screen is a real recording of this repository's code.
