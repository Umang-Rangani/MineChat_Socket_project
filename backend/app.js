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

//  MIDDLEWARE

// app.use(logger("dev"));
// app.use(express.json());
// app.use(express.urlencoded({ extended: false }));
// app.use(cookieParser());
// app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(logger("dev"));

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN,
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

let mongoConnectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!mongoConnectionPromise) {
    mongoConnectionPromise = mongoose
      .connect(process.env.MONGO_URI)
      .catch((error) => {
        mongoConnectionPromise = null;
        throw error;
      });
  }

  await mongoConnectionPromise;
};

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);

    res.status(503).json({
      success: false,
      message: "Database connection failed. Please try again.",
    });
  }
});



app.use("/", indexRouter);
app.use("/users", usersRouter);
app.use("/message", messageRouter);
app.use("/status", statusRouter);
app.use("/uploads", uploadsRouter);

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

    // ! DELETE MESSAGE FOR ME
    socket.on("deleteForMe", async ({ messageId, userId }) => {
      try {
        if (!messageId || !userId) return;

        // Only the logged-in socket user can delete for themselves
        if (socket.userId !== userId) return;

        const message = await Message.findById(messageId);

        if (!message) return;

        // Only sender or receiver can hide this message
        if (
          message.sender.toString() !== userId &&
          message.receiver.toString() !== userId
        ) {
          return;
        }

        await Message.findByIdAndUpdate(messageId, {
          $addToSet: { deletedFor: userId },
        });

        socket.emit("messageDeletedForMe", {
          messageId,
        });
      } catch (error) {
        console.log("Delete For Me Error:", error);
      }
    });

    // ! DELETE MESSAGE FOR EVERYONE
    socket.on("deleteForEveryone", async ({ messageId, userId }) => {
      try {
        if (!messageId || !userId) return;

        // Only the logged-in socket user can request deletion
        if (socket.userId !== userId) return;

        const message = await Message.findById(messageId);

        if (!message) return;

        // Only the original sender can delete for everyone
        if (message.sender.toString() !== userId) return;

        const senderId = message.sender.toString();
        const receiverId = message.receiver.toString();

        await Message.findByIdAndDelete(messageId);

        // Notify sender and receiver in real time
        const senderSocketId = onlineUsers.get(senderId);
        const receiverSocketId = onlineUsers.get(receiverId);

        const payload = { messageId };

        if (senderSocketId) {
          io.to(senderSocketId).emit("messageDeletedForEveryone", payload);
        }

        if (receiverSocketId && receiverSocketId !== senderSocketId) {
          io.to(receiverSocketId).emit("messageDeletedForEveryone", payload);
        }
      } catch (error) {
        console.log("Delete For Everyone Error:", error);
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

      // console.log("User offline:", socket.userId);
      // console.log("Last seen:", lastSeen);
      // console.log("Online users:", Array.from(onlineUsers.keys()));
    });
  });
}

// ! Socket setup export
app.setupSocket = setupSocket;

app.use(function (req, res, next) {
  next(createError(404));
});

app.use(function (err, req, res, next) {
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
    ...(req.app.get("env") === "development" && {
      error: err,
    }),
  });
});
module.exports = app;
