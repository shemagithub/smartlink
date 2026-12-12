/**
 * HDEV / production startup.
 * Settings → Start command: node server.js
 *
 * Works with Next.js `output: "standalone"` (preferred) or a full Next install.
 */
const path = require("path");
const fs = require("fs");

process.env.NODE_ENV = process.env.NODE_ENV || "production";

const standaloneServer = path.join(__dirname, "server.standalone.js");
const nestedStandalone = path.join(__dirname, ".next", "standalone", "server.js");

if (fs.existsSync(standaloneServer)) {
  require(standaloneServer);
} else if (fs.existsSync(nestedStandalone)) {
  require(nestedStandalone);
} else {
  // Fallback: classic Next server (needs full node_modules + .next)
  const { createServer } = require("http");
  const { parse } = require("url");
  const next = require("next");

  const hostname = process.env.HOSTNAME || "0.0.0.0";
  const port = Number(process.env.PORT) || 3000;
  const app = next({ dev: false, hostname, port, dir: __dirname });
  const handle = app.getRequestHandler();

  app
    .prepare()
    .then(() => {
      createServer(async (req, res) => {
        try {
          const parsedUrl = parse(req.url, true);
          await handle(req, res, parsedUrl);
        } catch (err) {
          console.error("Request error", req.url, err);
          res.statusCode = 500;
          res.end("Internal Server Error");
        }
      }).listen(port, hostname, () => {
        console.log(`SmartLink ready on http://${hostname}:${port}`);
      });
    })
    .catch((err) => {
      console.error("Failed to start SmartLink", err);
      process.exit(1);
    });
}
