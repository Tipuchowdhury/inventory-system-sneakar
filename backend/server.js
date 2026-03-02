import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server as SocketServer } from "socket.io";
import dotenv from "dotenv";
import prisma from "./db.js";
import dropsRouter from "./routes/drops.js";
import usersRouter from "./routes/users.js";
import {
  createReservation,
  completePurchase,
  cancelReservation,
  cleanupExpiredReservations,
} from "./services/reservationService.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  },
});

// Middleware
app.use(express.json());
app.use(cors());

// Routes
app.use("/api/drops", dropsRouter);
app.use("/api/users", usersRouter);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "OK" });
});

// WebSocket Events
const userReservations = new Map(); // Map of userId -> dropId for tracking

io.on("connection", (socket) => {
  console.log(`[WebSocket] User connected: ${socket.id}`);

  /**
   * Reserve an item
   */
  socket.on("reserve", async (data) => {
    const { userId, dropId } = data;
    console.log(
      "[Backend] Reserve event received - userId:",
      userId,
      "dropId:",
      dropId,
    );

    try {
      const reservation = await createReservation(userId, dropId);

      // Track reservation for cleanup on disconnect
      userReservations.set(`${userId}-${dropId}`, {
        userId,
        dropId,
        socketId: socket.id,
      });

      // Send success to client
      console.log("[Backend] Sending reserve:success with dropId:", dropId);
      socket.emit("reserve:success", {
        reservationId: reservation.id,
        expiresAt: reservation.expiresAt,
        dropId,
      });

      // Broadcast updated drop to all clients
      const updatedDrop = await prisma.drop.findUnique({
        where: { id: dropId },
      });
      io.emit("stock:update", updatedDrop);

      console.log(`[Reservation] User ${userId} reserved drop ${dropId}`);
    } catch (error) {
      socket.emit("reserve:error", {
        error: error.message,
      });
      console.error(`[Reservation Error] ${error.message}`);
    }
  });

  /**
   * Purchase a reserved item
   */
  socket.on("purchase", async (data) => {
    const { userId, dropId } = data;

    try {
      const purchase = await completePurchase(userId, dropId);

      // Clear tracking
      userReservations.delete(`${userId}-${dropId}`);

      // Send success to client
      socket.emit("purchase:success", {
        purchaseId: purchase.id,
        dropId,
      });

      // Broadcast updated drop and activity feed to all clients
      const updatedDrop = await prisma.drop.findUnique({
        where: { id: dropId },
      });

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { username: true },
      });

      io.emit("stock:update", updatedDrop);
      io.emit("activity:update", {
        dropId,
        username: user.username,
      });

      console.log(`[Purchase] User ${userId} purchased drop ${dropId}`);
    } catch (error) {
      socket.emit("purchase:error", {
        error: error.message,
      });
      console.error(`[Purchase Error] ${error.message}`);
    }
  });

  /**
   * Cancel a reservation
   */
  socket.on("cancel_reservation", async (data) => {
    const { userId, dropId } = data;

    try {
      await cancelReservation(userId, dropId);

      // Clear tracking
      userReservations.delete(`${userId}-${dropId}`);

      // Send success to client
      socket.emit("cancel_reservation:success", { dropId });

      // Broadcast updated drop to all clients
      const updatedDrop = await prisma.drop.findUnique({
        where: { id: dropId },
      });
      io.emit("stock:update", updatedDrop);

      console.log(
        `[Cancel] User ${userId} cancelled reservation for drop ${dropId}`,
      );
    } catch (error) {
      socket.emit("cancel_reservation:error", {
        error: error.message,
      });
      console.error(`[Cancel Error] ${error.message}`);
    }
  });

  socket.on("disconnect", () => {
    console.log(`[WebSocket] User disconnected: ${socket.id}`);
  });
});

// Cleanup expired reservations every 10 seconds
setInterval(async () => {
  await cleanupExpiredReservations();
}, 10000);

// Start server
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`[Server] Running on port ${PORT}`);
  console.log(`[Socket.IO] Ready for WebSocket connections`);
});

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n[Server] Shutting down gracefully...");
  await prisma.$disconnect();
  process.exit(0);
});
