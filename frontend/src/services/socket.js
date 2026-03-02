import io from "socket.io-client";

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5000";

let socket = null;

export const connectSocket = () => {
  if (socket && socket.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  socket.on("connect", () => {
    console.log("[Socket] Connected");
  });

  socket.on("disconnect", () => {
    console.log("[Socket] Disconnected");
  });

  socket.on("connect_error", (error) => {
    console.error("[Socket] Connection error:", error);
  });

  return socket;
};

export const getSocket = () => {
  return socket || connectSocket();
};

export const reserve = (userId, dropId) => {
  console.log(
    "[Socket] reserve called with userId:",
    userId,
    "dropId:",
    dropId,
  );
  const socket = getSocket();
  socket.emit("reserve", { userId, dropId });
};

export const onReserveSuccess = (callback) => {
  const socket = getSocket();
  socket.on("reserve:success", callback);
  return () => socket.off("reserve:success", callback);
};

export const onReserveError = (callback) => {
  const socket = getSocket();
  socket.on("reserve:error", callback);
  return () => socket.off("reserve:error", callback);
};

export const purchase = (userId, dropId) => {
  const socket = getSocket();
  socket.emit("purchase", { userId, dropId });
};

export const onPurchaseSuccess = (callback) => {
  const socket = getSocket();
  socket.on("purchase:success", callback);
  return () => socket.off("purchase:success", callback);
};

export const onPurchaseError = (callback) => {
  const socket = getSocket();
  socket.on("purchase:error", callback);
  return () => socket.off("purchase:error", callback);
};

// Cancel reservation
export const cancelReservation = (userId, dropId) => {
  const socket = getSocket();
  socket.emit("cancel_reservation", { userId, dropId });
};

export const onCancelReservationSuccess = (callback) => {
  const socket = getSocket();
  socket.on("cancel_reservation:success", callback);
  return () => socket.off("cancel_reservation:success", callback);
};

export const onStockUpdate = (callback) => {
  const socket = getSocket();
  socket.on("stock:update", callback);
  return () => socket.off("stock:update", callback);
};

export const onActivityUpdate = (callback) => {
  const socket = getSocket();
  socket.on("activity:update", callback);
  // Return unsubscribe function
  return () => socket.off("activity:update", callback);
};

// Cleanup
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
