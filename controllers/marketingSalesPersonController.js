const Officer = require("../models/officersModel");
const bcryptService = require("../services/bcryptService");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");

const marketingSalesRoles = ["marketing", "salesperson", "operations"];
const sensitiveFields = ["password", "resetPasswordOTP", "resetPasswordOTPExpires"];

const isMarketingSalesRole = (role) => marketingSalesRoles.includes(role);

const sanitizeUser = (user) => {
  const result = user.toObject();
  for (const field of sensitiveFields) {
    delete result[field];
  }
  return result;
};

const getUserName = (body) => {
  const userName = body.userName || body.username;
  return typeof userName === "string" ? userName.trim() : "";
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports.createMarketingSalesPerson = async (req, res) => {
  try {
    const body = req.body || {};
    const userName = getUserName(body);
    const { password, confirmPassword, role } = body;

    if (!userName || typeof password !== "string" || !password.trim()) {
      return res.status(400).json({
        success: false,
        message: "Username, password, and role are required.",
        data: null,
      });
    }

    if (!isMarketingSalesRole(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be marketing, salesperson, or operations.",
        data: null,
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
        data: null,
      });
    }

    const existingUser = await Officer.findOne({ userName });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Username already exists.",
        data: null,
      });
    }

    const hashedPassword = await bcryptService.hashPassword(password);
    const newUser = new Officer({
      userName,
      password: hashedPassword,
      role,
      adminId: req.info?._id || null,
      isActive: true,
    });

    const savedUser = await newUser.save();
    return res.status(201).json({
      success: true,
      message: "Marketing or sales person created successfully.",
      data: sanitizeUser(savedUser),
    });
  } catch (error) {
    console.error("Error creating marketing or sales person:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getAllMarketingSalesPersons = async (req, res) => {
  try {
    const { isActive, search, page = 1, limit = 50 } = req.query;
    const query = { role: { $in: marketingSalesRoles } };

    if (typeof req.query.role === "string" && req.query.role.trim()) {
      const role = req.query.role.trim();
      if (!isMarketingSalesRole(role)) {
        return res.status(400).json({
          success: false,
          message: "Role must be marketing, salesperson, or operations.",
          data: null,
        });
      }
      query.role = role;
    }

    if (typeof isActive !== "undefined" && isActive !== "") {
      if (isActive !== "true" && isActive !== "false") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false.",
          data: null,
        });
      }
      query.isActive = isActive === "true";
    }

    if (typeof search === "string" && search.trim()) {
      query.userName = new RegExp(escapeRegex(search.trim()), "i");
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;
    const totalCount = await Officer.countDocuments(query);
    const users = await Officer.find(query)
      .select("-password -resetPasswordOTP -resetPasswordOTPExpires")
      .populate("adminId", "userName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      message: "Marketing and sales persons fetched successfully.",
      data: users,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error) {
    console.error("Error fetching marketing and sales persons:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getMarketingSalesPersonById = async (req, res) => {
  try {
    const user = await Officer.findOne({
      _id: req.params.id,
      role: { $in: marketingSalesRoles },
    })
      .select("-password -resetPasswordOTP -resetPasswordOTPExpires")
      .populate("adminId", "userName");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Marketing or sales person not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Marketing or sales person fetched successfully.",
      data: user,
    });
  } catch (error) {
    console.error("Error fetching marketing or sales person by ID:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.updateMarketingSalesPerson = async (req, res) => {
  try {
    const body = req.body || {};
    const { id } = req.params;
    const user = await Officer.findOne({
      _id: id,
      role: { $in: marketingSalesRoles },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Marketing or sales person not found.",
        data: null,
      });
    }

    if (Object.prototype.hasOwnProperty.call(body, "userName") || Object.prototype.hasOwnProperty.call(body, "username")) {
      const userName = getUserName(body);
      if (!userName) {
        return res.status(400).json({
          success: false,
          message: "Username cannot be empty.",
          data: null,
        });
      }
      if (userName !== user.userName) {
        const existingUser = await Officer.findOne({ _id: { $ne: id }, userName });
        if (existingUser) {
          return res.status(409).json({
            success: false,
            message: "Username already in use by another user.",
            data: null,
          });
        }
        user.userName = userName;
      }
    }

    if (typeof body.password !== "undefined") {
      if (typeof body.password !== "string" || !body.password.trim()) {
        return res.status(400).json({
          success: false,
          message: "Password cannot be empty.",
          data: null,
        });
      }
      user.password = await bcryptService.hashPassword(body.password);
    }

    if (typeof body.isActive !== "undefined") {
      if (body.isActive !== true && body.isActive !== false && body.isActive !== "true" && body.isActive !== "false") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false.",
          data: null,
        });
      }
      user.isActive = body.isActive === true || body.isActive === "true";
    }

    if (typeof body.role !== "undefined") {
      if (!isMarketingSalesRole(body.role)) {
        return res.status(400).json({
          success: false,
          message: "Role must be marketing, salesperson, or operations.",
          data: null,
        });
      }
      user.role = body.role;
    }

    const updatedUser = await user.save();
    return res.status(200).json({
      success: true,
      message: "Marketing or sales person updated successfully.",
      data: sanitizeUser(updatedUser),
    });
  } catch (error) {
    console.error("Error updating marketing or sales person:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.deleteMarketingSalesPerson = async (req, res) => {
  try {
    const user = await Officer.findOne({
      _id: req.params.id,
      role: { $in: marketingSalesRoles },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Marketing or sales person not found.",
        data: null,
      });
    }

    await deleteEmailThreadsByContext(user._id, ["Officer"]);
    const deletedUser = await Officer.findOneAndDelete({
      _id: user._id,
      role: { $in: marketingSalesRoles },
    });

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: "Marketing or sales person not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Marketing or sales person deleted successfully.",
      data: null,
    });
  } catch (error) {
    console.error("Error deleting marketing or sales person:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.toggleMarketingSalesPersonStatus = async (req, res) => {
  try {
    const user = await Officer.findOne({
      _id: req.params.id,
      role: { $in: marketingSalesRoles },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Marketing or sales person not found.",
        data: null,
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Marketing or sales person ${user.isActive ? "activated" : "deactivated"} successfully.`,
      data: {
        _id: user._id,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Error toggling marketing or sales person status:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};
