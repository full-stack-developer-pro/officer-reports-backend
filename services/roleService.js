module.exports.superadmin = async (req, res, next) => {
  try {
    if (req.info.role === 'superadmin' || req.info.role === 'admin' || req.info.role === 'leadAdmin') {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Superadmin or Admin privileges required.",
        data: null
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null
    });
  }
};

module.exports.admin = async (req, res, next) => {
  try {
    if (req.info.role === 'admin' || req.info.role === 'superadmin') {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required.",
        data: null
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null
    });
  }
};

module.exports.adminOrSuperAdmin = async (req, res, next) => {
  try {
    if (req.info.role === 'admin' || req.info.role === 'superadmin') {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Admin or Superadmin privileges required.",
        data: null
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null
    });
  }
};

module.exports.activityAdmin = async (req, res, next) => {
  try {
    const role = req.info.role;
    if (
      role === "activityadmin" ||
      role === "activitysuperadmin"
    ) {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Activity admin privileges required.",
        data: null,
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null,
    });
  }
};

module.exports.activitySuperAdmin = async (req, res, next) => {
  try {
    const role = req.info.role;
    if (role === "activitysuperadmin") {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Activity superadmin privileges required.",
        data: null,
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null,
    });
  }
};

module.exports.teamMember = async (req, res, next) => {
  try {
    const role = req.info.role;
    if (
      role === "teammember" ||
      role === "activityadmin" ||
      role === "activitysuperadmin"
    ) {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Team member or Activity Admin privileges required.",
        data: null
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null
    });
  }
};

module.exports.teamMemberOnly = async (req, res, next) => {
  try {
    const role = req.info.role;
    if (role === "teammember") {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Team member privileges required.",
        data: null
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null
    });
  }
};

module.exports.officer = async (req, res, next) => {
  try {
    if (req.info.role === 'officer' || req.info.role === 'admin' || req.info.role === 'superadmin') {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Officer privileges required.",
        data: null
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null
    });
  }
};

module.exports.adminOrOfficer = async (req, res, next) => {
  try {
    if (req.info.role === 'admin' || req.info.role === 'officer') {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: "Access denied. Admin or Officer privileges required.",
        data: null
      });
    }
  } catch (error) {
    console.error("Authorization error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during authorization.",
      data: null
    });
  }
};