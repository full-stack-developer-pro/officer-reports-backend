const  jwt = require('jsonwebtoken');

module.exports.checkUserAuth = async (req, res, next) => {
  let token;
  const { authorization } = req.headers;
  
  if (authorization && authorization.startsWith('Bearer')) {
    try {
      token = authorization.split(' ')[1];
      const { data } = jwt.verify(token, process.env.JWT_SECRET);
      req.info = data; 
      next(); 
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).send({ 
          status: false, 
          message: "Session expired, please log in again." 
        });
      }
      return res.status(401).send({ 
        status: false, 
        message: "Unauthorized User" 
      });
    }
  }
  if (!token) {
    return res.status(401).send({
      status: "failed", 
      message: "Unauthorized User, No Token"
    });
  }
};

// module.exports.checkUserAuth = async (req, res, next) => {
//   let token
//   const { authorization } = req.headers
//   if (authorization && authorization.startsWith('Bearer')) {
//     try {
//       token = authorization.split(' ')[1]
//       const { data } = jwt.verify(token, process.env.JWT_SECRET)
//       req.info = data
//       next()
//     } catch (error) {
//       console.log(error)
//       res.status(401).send({ status: false, message: "Unauthorized User" })
//     }
//   }
//   if (!token) {
//     res.status(401).send({ "status": "failed", "message": "Unauthorized User, No Token" })
//   } 
// }


