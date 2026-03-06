const License = require("../models/licenseModel");

const DEFAULT_DURATIONS = ["Monthly", "Yearly", "Quaterly"];

module.exports.addLicense = async (req, res) => {
  try {
    const {
      licenseName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      licenseEmailId,
      accountNumber,
      paymentMode
    } = req.body;

    const licenseData = await License.create({
      licenseName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      licenseEmailId,
      accountNumber,
      paymentMode
    });

    const savedData = await licenseData.save();

    return res
      .status(201)
      .json({
        success: true,
        message: "License Added Successfully.",
        data: savedData,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.updateLicense = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      licenseName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      licenseEmailId,
      accountNumber,
      paymentMode
    } = req.body;

    const updateData = await License.findByIdAndUpdate(
      id,
      {
        licenseName,
        planDuration,
        startDate,
        expiryDate,
        cost,
        name,
        email,
        phoneNo,
        licenseEmailId,
        accountNumber,
        paymentMode
      },
      { new: true },
    );

    return res
      .status(200)
      .json({
        success: true,
        message: "License Updated Successfully.",
        data: updateData,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.getLicense = async (req, res) => {
  try {
    const { id } = req.params;

    const getData = await License.findById(id);

    if (!getData) {
      return res
        .status(404)
        .json({ success: false, message: "License Not Found.", data: null });
    }

    return res
      .status(200)
      .json({
        success: true,
        message: "License Get Successfully.",
        data: getData,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.getLicenses = async (req, res) => {
  try {
    const getData = await License.find();

    return res
      .status(200)
      .json({
        success: true,
        message: "Licenses Get Successfully.",
        data: getData,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.deleteLicense = async (req, res) => {
  try {
    const { id } = req.params;

    const deleteData = await License.findByIdAndDelete(id);

    if (!deleteData) {
      return res
        .status(404)
        .json({ success: false, message: "License Not Found.", data: null });
    }

    return res
      .status(200)
      .json({
        success: true,
        message: "License Deleted Successfully.",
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

    const updatedLicense = await License.findByIdAndUpdate(
      id,
      { $addToSet: { planDuration: { $each: planDuration } } },
      { new: true },
    );

    return res
      .status(200)
      .json({
        success: true,
        message: "Duration Added Successfully.",
        data: updatedLicense,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};
