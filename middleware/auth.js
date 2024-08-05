const  jwt = require('jsonwebtoken')

module.exports.checkUserAuth = async (req, res, next) => {
  let token
  const { authorization } = req.headers
  if (authorization && authorization.startsWith('Bearer')) {
    try {
      token = authorization.split(' ')[1]
      const { data } = jwt.verify(token, process.env.JWT_SECRET)
      req.info = data
      next()
    } catch (error) {
      console.log(error)
      res.status(401).send({ status: false, message: "Unauthorized User" })
    }
  }
  if (!token) {
    res.status(401).send({ "status": "failed", "message": "Unauthorized User, No Token" })
  } 
}


module.exports.authorize = (roles) => {
  return (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).send('Forbidden');
    
    jwt.verify(token,  process.env.JWT_SECRET , (err, decoded) => {
      if (err) return res.status(403).send('Forbidden');
      
      if (!roles.includes(decoded.role)) {
        return res.status(403).send('Forbidden');
      }
      
      req.user = decoded;
      next();
    });
  };
};


