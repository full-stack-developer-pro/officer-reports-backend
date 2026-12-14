const Officer = require("../models/officersModel");
const bcryptService = require("../services/bcryptService");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");

module.exports.createTeamMember = async (req, res) => {
  try {
    const userName = (req.body.userName || req.body.username || "").trim();
    const { password, confirmPassword, teamMemberRole } = req.body;

    if (!userName || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required.",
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

    const newTeamMember = new Officer({
      userName,
      password: hashedPassword,
      role: "teammember",
      teamMemberRole: teamMemberRole || "teammember",
      adminId: req.info?._id || null,
      isActive: true,
    });

    const savedUser = await newTeamMember.save();

    const result = savedUser.toObject();
    delete result.password;
    delete result.resetPasswordOTP;
    delete result.resetPasswordOTPExpires;

    return res.status(201).json({
      success: true,
      message: "Team member created successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Error creating team member:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getAllTeamMembers = async (req, res) => {
  try {
    const { isActive, search, teamMemberRole, page = 1, limit = 50 } = req.query;

    const query = {
      role: "teammember",
    };

    if (typeof isActive !== "undefined" && isActive !== "") {
      query.isActive = isActive === "true" || isActive === true;
    }

    if (teamMemberRole && teamMemberRole.trim()) {
      query.teamMemberRole = teamMemberRole.trim();
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      query.userName = searchRegex;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 50);
    const skip = (pageNum - 1) * limitNum;

    const totalCount = await Officer.countDocuments(query);

    const teamMembers = await Officer.find(query)
      .select("-password -resetPasswordOTP -resetPasswordOTPExpires")
      .populate("adminId", "userName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      message: "Team members fetched successfully.",
      data: teamMembers,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error) {
    console.error("Error fetching team members:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getTeamMemberById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await Officer.findOne({
      _id: id,
      role: "teammember",
    })
      .select("-password -resetPasswordOTP -resetPasswordOTPExpires")
      .populate("adminId", "userName");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Team member fetched successfully.",
      data: user,
    });
  } catch (error) {
    console.error("Error fetching team member by ID:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.updateTeamMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { password, isActive, teamMemberRole } = req.body;
    const userName = (req.body.userName || req.body.username || "").trim();

    const user = await Officer.findOne({
      _id: id,
      role: "teammember",
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
        data: null,
      });
    }

    if (userName && userName !== user.userName) {
      const existingUser = await Officer.findOne({
        _id: { $ne: id },
        userName,
      });
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Username already in use by another user.",
          data: null,
        });
      }
      user.userName = userName;
    }

    if (password && password.trim()) {
      user.password = await bcryptService.hashPassword(password.trim());
    }

    if (typeof isActive !== "undefined") {
      user.isActive = isActive === true || isActive === "true";
    }

    if (typeof teamMemberRole !== "undefined") {
      user.teamMemberRole = teamMemberRole && teamMemberRole.trim() ? teamMemberRole.trim() : null;
    }

    const updatedUser = await user.save();

    const result = updatedUser.toObject();
    delete result.password;
    delete result.resetPasswordOTP;
    delete result.resetPasswordOTPExpires;

    return res.status(200).json({
      success: true,
      message: "Team member updated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Error updating team member:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.deleteTeamMember = async (req, res) => {
  try {
    const { id } = req.params;

    const teamMember = await Officer.findOne({
      _id: id,
      role: "teammember",
    });

    if (!teamMember) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
        data: null,
      });
    }

    await deleteEmailThreadsByContext(teamMember._id, ["Officer"]);
    const deleted = await Officer.findOneAndDelete({
      _id: teamMember._id,
      role: "teammember",
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Team member deleted successfully.",
      data: null,
    });
  } catch (error) {
    console.error("Error deleting team member:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.toggleStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await Officer.findOne({
      _id: id,
      role: "teammember",
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
        data: null,
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Team member ${user.isActive ? "activated" : "deactivated"} successfully.`,
      data: {
        _id: user._id,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Error toggling team member status:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};
