const mongoose = require("mongoose");
const Admin = require("../models/officersModel");
const AdminNote = require("../models/adminNoteModel");

module.exports.sendAdminNote = async (req, res) => {
  try {
    const { adminId, content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Content is required.",
        data: null,
      });
    }

    const admin = await Admin.findOne({
      _id: adminId,
      role: { $in: ["admin", "leadAdmin"] },
    }).select("_id");

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found.",
        data: null,
      });
    }

    const note = await AdminNote.create({
      adminId,
      senderId: req.info._id,
      content: content.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Note sent successfully.",
      data: note,
    });
  } catch (error) {
    console.error("Error sending admin note:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.getAdminNotes = async (req, res) => {
  try {
    const notes = await AdminNote.find({
      $or: [
        { adminId: req.info._id },
        { senderId: req.info._id },
      ],
    })
      .populate("senderId", "firstName lastName role")
      .populate("adminId", "firstName lastName role")
      .sort({ createdAt: -1 });

    const notesWithType = notes.map((note) => ({
      ...note.toObject(),
      noteType: note.senderId?._id?.toString() === req.info._id.toString()
        ? "sent"
        : "received",
    }));

    return res.status(200).json({
      success: true,
      message: "Admin notes fetched successfully.",
      data: notesWithType,
    });
  } catch (error) {
    console.error("Error fetching admin notes:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};
