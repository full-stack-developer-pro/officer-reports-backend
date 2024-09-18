module.exports.admin= async (req,res,next) => {
    try {
      if(req.info.role === 'admin'){
         next()
      }else{
        res.status(401).send({success:false,message:"Unauthorized"})
      }
    } catch (error) {
      console.log("Something Went Wrong");
    }
  }

  module.exports.client= async (req,res,next) => {
    try {
      if(req.info.role === 'client'){
         next()
      }else{
        res.status(401).send({success:false,message:"Unauthorized"})
      }
    } catch (error) {
      console.log("Something Went Wrong");
    }
  }
  
  