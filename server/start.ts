import { createServer } from "node:http";
import { wardServer } from "./index";

createServer((req, res) => wardServer(req, res, () => {
  res.writeHead(404);
  res.end();
})).listen(3210, "127.0.0.1");
