const mongoose=require("mongoose");
const url=  process.env.MONGO_URL;

module.exports.connectdb=async(req,res)=>{
    try{
        await mongoose.connect(url,{
            useNewUrlParser:true,
            useUnifiedTopology:true
        }).then((res)=>{
            console.log("Database Connected Successfully")
        }).catch((error)=>{
            console.log(error);
            console.log("Something Went Wrong")
        })
    }catch(error){
        console.log(error);
        console.log("Something Went Wrong")
    } 
}