# Palata

Palata is a bilingual nursing workstation for postoperative and rehabilitation wards. Open the nursing station from the landing page. Staff can admit patients, record care orders, review room cameras and respond to alerts.

## Run on the ward network

Use Node.js 22.13 or newer.

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Open port 8080 on the workstation server. The development server and production preview both provide the same-origin admissions API.

```sh
npm run typecheck
npm run build
npm run preview -- --host 0.0.0.0
```

For an on-premises container, mount a persistent directory or volume for the admissions database.

```sh
docker build -t palata .
docker run --name palata -p 8080:80 -v palata-records:/var/lib/palata palata
```

The app expects the hospital to control access to its network and workstations. The nursing and administration views in Settings control which tools appear. The app has no individual sign-in.

## Patient records and monitoring

Choose **Patients → Add patient**. Staff can assign a vacant mapped bed or enter a new room number. New rooms appear in the room selector and roster. Camera access becomes available for rooms with a configured camera. Walking ability and walking orders are recorded separately.

The server stores admissions in SQLite under `.ward-data` by default. Set `PALATA_DATA_DIR` to use a different private directory outside the static web root. Workstations read records from the same server. Occupied beds are checked again when the admission is saved. Serving only `dist/` omits the admissions API.

The initial wards and patients are fictional. Camera examples and simulated events demonstrate the response workflow. A connected edge model, hospital camera streams and external nurse notifications require integration with the hospital’s systems. Alert responses in the demonstration are local to the current station session.
