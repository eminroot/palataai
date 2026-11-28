import { createServer } from "node:http";
import { admissions } from "./admissions";

createServer((req, res) => admissions(req, res, () => {
  res.writeHead(404);
  res.end();
})).listen(3210, "127.0.0.1");
