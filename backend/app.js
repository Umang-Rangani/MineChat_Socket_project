var createError = require("http-errors");
var express = require("express");
var path = require("path");
var cookieParser = require("cookie-parser");
var logger = require("morgan");
var cors = require("cors");
const mongoose = require("mongoose");
var dotenv = require("dotenv");

var indexRouter = require("./routes/index");
var usersRouter = require("./routes/users");
var messageRouter = require("./routes/message");
var statusRouter = require("./routes/status");
var uploadsRouter = require("./routes/upload");

const Message = require("./model/message");
const User = require("./model/user");

dotenv.config();

var app = express();

//  VIEW ENGINE

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "jade");

//  MIDDLEWARE

app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN,
    credentials: true,
  }),
);

app.use("/", indexRouter);
app.use("/users", usersRouter);
app.use("/message", messageRouter);
app.use("/status", statusRouter);
app.use("/uploads", uploadsRouter);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connect");
  })
  .catch((err) => {
    console.error("MongoDB Error:", err);
  });

// ! SOCKET.IO
const onlineUsers = new Map();

function setupSocket(io) {
  io.on("connection", (socket) => {
    // console.log('Socket Connected:', socket.id)

    // JOIN CHAT GET
    socket.on("joinChat", (userId) => {
      if (!userId) return;

      onlineUsers.set(userId, socket.id);
      socket.userId = userId;

      // Send current online users to the newly joined user
      socket.emit("onlineUsers", {
        users: Array.from(onlineUsers.keys()),
      });

      // Tell all OTHER users that this user is online
      socket.broadcast.emit("userOnline", {
        userId,
      });

      console.log("Online users:", Array.from(onlineUsers.keys()));
    });

    // ! privateMessage send => GET & save database
    socket.on("privateMessage", async (data) => {
      try {
        const { sender, receiver, content, type = "text" } = data;

        if (!sender || !receiver || !content?.trim()) {
          return;
        }

        const receiverSocketId = onlineUsers.get(receiver);

        const msg = await Message.create({
          sender,
          receiver,
          content: content.trim(),
          type,
          delivered: !!receiverSocketId,
          seen: false,
        });

        socket.emit("privateMessage", msg);

        if (receiverSocketId) {
          io.to(receiverSocketId).emit("privateMessage", msg);
        }
      } catch (error) {
        console.log("Private Message Error:", error);
      }
    });

    // ! MARK MESSAGES AS SEEN
    socket.on("markMessagesSeen", async ({ readerId, senderId }) => {
      try {
        if (!readerId || !senderId) return;

        // Reader દ્વારા sender ના unread messages ને seen કરો
        const result = await Message.updateMany(
          {
            sender: senderId,
            receiver: readerId,
            seen: false,
          },
          {
            $set: { seen: true },
          },
        );

        if (result.modifiedCount > 0) {
          // Sender ને blue tick માટે notification મોકલો
          const senderSocketId = onlineUsers.get(senderId);

          if (senderSocketId) {
            io.to(senderSocketId).emit("messagesSeen", {
              readerId,
              senderId,
            });
          }
        }
      } catch (error) {
        console.log("Mark Messages Seen Error:", error);
      }
    });

    // ! DISCONNECT
    socket.on("disconnect", async () => {
      if (!socket.userId) return;

      onlineUsers.delete(socket.userId);

      const lastSeen = new Date();

      // Update User's lastSeen
      await User.findByIdAndUpdate(socket.userId, {
        lastSeen,
      });

      // Tell other users
      socket.broadcast.emit("userOffline", {
        userId: socket.userId,
        lastSeen,
      });

      console.log("User offline:", socket.userId);
      console.log("Last seen:", lastSeen);
      console.log("Online users:", Array.from(onlineUsers.keys()));
    });
  });
}

// ! Socket setup export
app.setupSocket = setupSocket;

app.use(function (req, res, next) {
  next(createError(404));
});

app.use(function (err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get("env") === "development" ? err : {};

  res.status(err.status || 500);

  res.render("error");
});

module.exports = app;
