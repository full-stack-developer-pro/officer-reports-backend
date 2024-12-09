const TrainingSession = require("../models/trainingSessionModel");

module.exports.trainingForm = async (req,res) => {
   try {
    const { adminId, firstName, lastName, company, phoneNo, country, province } = req.body;

    const formData = await TrainingSession.create({
        adminId, firstName, lastName, company, phoneNo, country, province
    });

    const savedData = await formData.save();
     
    return res.status(200).json({
        success: true,
        msg: "Form Submitted Successfully!",
        data: savedData
    })
   } catch (error) {
    return res.status(500).json({
        success: true,
        msg: "Internal Server Error!",
        data: savedData
    })
   }
}