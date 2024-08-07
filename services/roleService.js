module.exports.customer= async (req,res,next) => {
    try {
      if(req.info.role === 'customer'){
         next()
      }else{
        res.status(401).send({success:false,message:"Invalid Request"})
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
        res.status(401).send({success:false,message:"Invalid Request"})
      }
    } catch (error) {
      console.log("Something Went Wrong");
    }
  }
  

  module.exports.user= async (req,res,next) => {
    try {
      if(req.info.role === 'admin' || req.info.role === 'user'){
         next()
      }else{
        res.status(401).send({success:false,message:"Invalid Request"})
      }
    } catch (error) {
      console.log("Something Went Wrong");
    }
  }
  
  