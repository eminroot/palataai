// Plays the part of the camera model for a demonstration: reports that the patient in
// Room 6 of Ward 3B (whose camera clip shows the fall) is on the floor. The ward server
// then alerts every nurse phone on the ward.
//
//   npm run demo:fall                          (server on http://localhost:8080)
//   npm run demo:fall -- http://localhost:5191
//   npm run demo:fall -- http://localhost:8080 cam-3b-02

const server = (process.argv[2] || "http://localhost:8080").replace(/\/$/, "");
const cameraId = process.argv[3] || "cam-3b-06";

const res = await fetch(`${server}/api/alerts`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ kind: "fall", cameraId, confidence: 0.94, source: "demo" }),
}).catch((e) => {
  console.error(`Could not reach the ward server at ${server}: ${e.message}`);
  process.exit(1);
});
const alert = await res.json();
if (!res.ok) {
  console.error(`The ward server refused the alert (${res.status}): ${JSON.stringify(alert)}`);
  process.exit(1);
}
const s = alert.summary;
console.log(`${res.status === 201 ? "Raised" : "Already open"}: ${s.title.en} · ${s.room.en}${s.bed ? " · " + s.bed.en : ""}${s.patient ? " · " + s.patient : ""}`);
console.log(`Alert ${alert.id}, sent to every phone listening on ${s.ward.en}.`);
