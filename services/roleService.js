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
    if (req.info.role === 'admin') {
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