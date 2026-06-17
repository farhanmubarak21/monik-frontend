//api/socket.js
import { io } from "socket.io-client";

const socket = io("https://monik-backend-production.up.railway.app", {
  transports: ["websocket"]
});

export default socket;
