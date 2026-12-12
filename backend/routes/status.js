var express = require("express");
const { default: Status } = require("../model/status");
const authMiddleware = require("../middleware/authMiddleware");
var router = express.Router();

/* GET home page. */
router.get("/all", async (req, res, next) => {
  try {
    const data = await Status.find();
    res.status(200).json(data);
  } catch (error) {
    console.log(error);
  }
});

router.get("/", authMiddleware, async (req, res) => {
  try {
    const data = await Status.find({
      expiresAt: { $gt: new Date() },
    })
      .populate("userId", "name image")
      .sort({ createdAt: 1 });

    res.status(200).json(data);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: "Failed to get status",
    });
  }
});

router.get("/users", authMiddleware, async (req, res) => {
  try {
    const currentUserId = req.user.userId;

    const data = await Status.find({
      expiresAt: { $gt: new Date() },
      userId: { $ne: currentUserId },
    })
      .populate("userId", "name image")
      .sort({ createdAt: -1 });

    const usersMap = new Map();

    data.forEach((status) => {
      if (!status.userId) return;

      const userId = status.userId._id.toString();

      if (!usersMap.has(userId)) {
        usersMap.set(userId, {
          _id: status.userId._id,
          name: status.userId.name,
          image: status.userId.image,
          hasUnseenStatus: false,
          latestStatusAt: status.createdAt,
        });
      }

      const isSeen = status.viewers.some(
        (viewer) => viewer.user.toString() === currentUserId.toString(),
      );

      if (!isSeen) {
        usersMap.get(userId).hasUnseenStatus = true;
      }
    });

    res.status(200).json([...usersMap.values()]);
  } catch (error) {
    console.log("Get Status Users Error:", error);

    res.status(500).json({
      message: "Failed to get status users",
    });
  }
});

router.get("/my-status", authMiddleware, async (req, res) => {
  try {
    const data = await Status.find({
      expiresAt: { $gt: new Date() },
    })
      .populate("userId", "name image")
      .sort({ createdAt: 1 });

    res.status(200).json(data);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: "Failed to get status",
    });
  }
});

// MARK STATUS AS SEEN
router.post("/:id/view", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const status = await Status.findOne({
      _id: id,
      expiresAt: { $gt: new Date() },
    });

    if (!status) {
      return res.status(404).json({
        success: false,
        message: "Status not found or expired",
      });
    }

    if (status.userId.toString() === userId.toString()) {
      return res.status(200).json({
        success: true,
        message: "Own status",
      });
    }

    await Status.updateOne(
      {
        _id: id,
        "viewers.user": { $ne: userId },
      },
      {
        $push: {
          viewers: {
            user: userId,
            viewedAt: new Date(),
          },
        },
      },
    );

    res.status(200).json({
      success: true,
      message: "Status marked as seen",
    });
  } catch (error) {
    console.log("Mark Status Seen Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to mark status as seen",
    });
  }
});

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { content, description, type, backgroundColor, textColor } = req.body;

    console.log(
      "content, description, type, backgroundColor ",
      content,
      description,
      type,
      backgroundColor,
      textColor,
    );

    const userId = req.user.userId;

    const data = await Status.create({
      userId,
      content,
      description,
      type,
      backgroundColor,
      textColor,
    });

    res.status(201).json(data);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: "Failed to create status",
    });
  }
});

// ! status delete krva mate
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const status = await Status.findById(id);

    if (!status) {
      return res.status(404).json({
        message: "Status not found",
      });
    }

    // 🔐 Only status owner can delete
    if (status.userId.toString() !== req.user.userId.toString()) {
      return res.status(403).json({
        message: "You can delete only your own status",
      });
    }

    await Status.findByIdAndDelete(id);

    res.status(200).json({
      message: "Status deleted successfully",
    });
  } catch (error) {
    console.log("Delete Status Error:", error);

    res.status(500).json({
      message: "Failed to delete status",
    });
  }
});

router.delete("/", async (req, res) => {
  try {
    const daat = await Status.deleteMany();
    res.json(daat);
  } catch (error) {
    console.log(error);
  }
});
module.exports = router;
