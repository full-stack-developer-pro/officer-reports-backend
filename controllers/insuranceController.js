const Insurance = require("../models/insuranceModel");

const DEFAULT_DURATIONS = ["Monthly", "Yearly", "Quaterly"];

module.exports.addInsurance = async (req, res) => {
  try {
    const {
      insuranceName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      insuranceEmailId,
      accountNumber,
      paymentMode
    } = req.body;

    const insuranceData = await Insurance.create({
      insuranceName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      insuranceEmailId,
      accountNumber,
      paymentMode
    });

    const savedData = await insuranceData.save();

    return res
      .status(201)
      .json({
        success: true,
        message: "Insurance Added Successfully.",
        data: savedData,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.updateInsurance = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      insuranceName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      insuranceEmailId,
      accountNumber,
      paymentMode
    } = req.body;

    const updateData = await Insurance.findByIdAndUpdate(
      id,
      {
        insuranceName,
        planDuration,
        startDate,
        expiryDate,
        cost,
        name,
        email,
        phoneNo,
        insuranceEmailId,
        accountNumber,
        paymentMode
      },
      { new: true },
    );

    return res
      .status(200)
      .json({
        success: true,
        message: "Insurance Updated Successfully.",
        data: updateData,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.getInsurance = async (req, res) => {
  try {
    const { id } = req.params;

    const getData = await Insurance.findById(id);

    if (!getData) {
      return res
        .status(404)
        .json({ success: false, message: "Insurance Not Found.", data: null });
    }

    return res
      .status(200)
      .json({
        success: true,
        message: "Insurance Get Successfully.",
        data: getData,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.getInsurances = async (req, res) => {
  try {
    const getData = await Insurance.find();

    return res
      .status(200)
      .json({
        success: true,
        message: "Insurances Get Successfully.",
        data: getData,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.deleteInsurance = async (req, res) => {
  try {
    const { id } = req.params;

    const deleteData = await Insurance.findByIdAndDelete(id);

    if (!deleteData) {
      return res
        .status(404)
        .json({ success: false, message: "Insurance Not Found.", data: null });
    }

    return res
      .status(200)
      .json({
        success: true,
        message: "Insurance Deleted Successfully.",
        data: deleteData,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.addDuration = async (req, res) => {
  try {
    const { id } = req.params;
    let { planDuration } = req.body;

    if (typeof planDuration === "string") {
      planDuration = [planDuration];
    }

    const updatedInsurance = await Insurance.findByIdAndUpdate(
      id,
      { $addToSet: { planDuration: { $each: planDuration } } },
      { new: true },
    );

    return res
      .status(200)
      .json({
        success: true,
        message: "Duration Added Successfully.",
        data: updatedInsurance,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};
