module.exports.admin= async (req,res,next) => {
    try {
      if(req.info.role === 'admin'){
         next()
      }else{
        res.status(401).send({success:false,message: "Bad Request! Unauthorized!!"})
      }
    } catch (error) {
      console.log("Something Went Wrong");
    }
  }

  module.exports.officer= async (req,res,next) => {
    try {
      if(req.info.role === 'officer'){
         next()
      }else{
        res.status(401).send({success:false,message: "Bad Request! Unauthorized!!"})
      }
    } catch (error) {
      console.log("Something Went Wrong");
    }
  }

  module.exports.adminOrOfficer= async (req,res,next) => {
    try {
      if(req.info.role === 'admin' || req.info.role === 'officer'){
         next()
      }else{
        res.status(401).send({success:false,message: "Bad Request! Unauthorized!!"})
      }
    } catch (error) {
      console.log("Something Went Wrong");
    }
  }
  
  