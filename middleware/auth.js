const  jwt = require('jsonwebtoken');

module.exports.checkUserAuth = async (req, res, next) => {
  let token;
  const { authorization } = req.headers;

  if (!authorization || !authorization.startsWith('Bearer')) {
    return res.status(401).json({ 
      success: false,
      message: "Access denied. No authentication token provided." 
    });
  }

  try {
    token = authorization.split(' ')[1];
    const { data } = jwt.verify(token, process.env.JWT_SECRET);
    req.info = data;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false,
        message: "Session expired. Please log in again." 
      });
    }
    return res.status(401).json({ 
      success: false,
      message: "Invalid or corrupted authentication token." 
    });
  }
};

