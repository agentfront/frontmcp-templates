# Sections that the README of every Node version shares

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

The MCP server is at http://localhost:3000/mcp. It starts again when you change a file.

To run it as in production:

```bash
npm run build
npm start
```

```bash
npm test             # the code of the server
npm run test:e2e     # the built server, called over HTTP
```

## Run it in Docker

```bash
docker build -t my-mcp-server .
docker run --rm -p 127.0.0.1:3000:3000 my-mcp-server
```

The image has Node.js 24, the built server and the packages it needs. It runs as the user `node`, not as root, and Docker asks `/healthz` every 30 seconds if the server is well.

Outside a container, the server answers only your own computer. In the image `FRONTMCP_BIND_ADDRESS` is `all`, so it answers everyone who can reach the container. The `127.0.0.1:` in the command keeps that to your computer.

## Settings

Nothing here is needed to run it. `npm run dev` and `npm start` also read a `.env` file, and Docker reads it with `--env-file .env`.

| Setting | What it does |
| --- | --- |
| `PORT` | The port. It is 3000 unless you set it |
| `FRONTMCP_BIND_ADDRESS` | `all` lets other computers reach the server. Without it, only this one can |
| `FRONTMCP_ALLOWED_HOSTS` | The host names the server answers to, with commas between them. It refuses every other |

## Connect an AI app

For Claude Code on the same computer:

```bash
claude mcp add --transport http my-mcp-server http://localhost:3000/mcp
```

Other apps on your computer take the same address, `http://localhost:3000/mcp`.

ChatGPT and Claude on the web need an address on the internet that starts with `https://`. Put a proxy with a certificate in front of the server, and set `FRONTMCP_ALLOWED_HOSTS` to its name, for example `mcp.example.com`. For Docker write `mcp.example.com,127.0.0.1:3000`, because the health check uses the second one. Then add `https://mcp.example.com/mcp` to the app.
