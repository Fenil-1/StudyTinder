const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    cors: { origin: process.env.NEXTAUTH_URL || "http://localhost:3000", methods: ["GET", "POST"] },
  });

  // Store io on global so API routes can emit events
  global.io = io;

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    // Join a group room
    socket.on("join-group", (groupId) => {
      socket.join(`group:${groupId}`);
      console.log(`Socket ${socket.id} joined group:${groupId}`);
    });

    socket.on("leave-group", (groupId) => {
      socket.leave(`group:${groupId}`);
    });

    // Join personal notification room
    socket.on("join-user", (userId) => {
      socket.join(`user:${userId}`);
    });

    // Typing indicator
    socket.on("typing", ({ groupId, userId, userName }) => {
      socket.to(`group:${groupId}`).emit("user-typing", { userId, userName });
    });

    socket.on("stop-typing", ({ groupId, userId }) => {
      socket.to(`group:${groupId}`).emit("user-stop-typing", { userId });
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  const PORT = process.env.PORT || 3000;
  httpServer.listen(PORT, () => {
    console.log(`> StudySync ready on http://localhost:${PORT}`);
  });
});
