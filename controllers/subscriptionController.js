const Subscription = require("../models/subscriptionModel");

const DEFAULT_DURATIONS = ["Monthly", "Yearly", "Quaterly"];

module.exports.addSubscription = async (req, res) => {
  try {
    const {
      subscriptionName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      subscriptionEmailId,
      password,
      accountNumber,
      paymentMode
    } = req.body;

    const subscriptionData = await Subscription.create({
      subscriptionName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      subscriptionEmailId,
      password,
      accountNumber,
      paymentMode
    });

    const savedData = await subscriptionData.save();

    return res
      .status(201)
      .json({
        success: true,
        message: "Subscription Added Successfully.",
        data: savedData,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.updateSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      subscriptionName,
      planDuration,
      startDate,
      expiryDate,
      cost,
      name,
      email,
      phoneNo,
      subscriptionEmailId,
      password,
      accountNumber,
      paymentMode
    } = req.body;

    const updateData = await Subscription.findByIdAndUpdate(
      id,
      {
        subscriptionName,
        planDuration,
        startDate,
        expiryDate,
        cost,
        name,
        email,
        phoneNo,
        subscriptionEmailId,
        password,
        accountNumber,
        paymentMode
      },
      { new: true },
    );

    return res
      .status(200)
      .json({
        success: true,
        message: "Subscription Updated Successfully.",
        data: updateData,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.getSubscription = async (req, res) => {
  try {
    const { id } = req.params;

    const getData = await Subscription.findById(id);

    if (!getData) {
      return res
        .status(404)
        .json({
          success: false,
          message: "Subscription Not Found.",
          data: null,
        });
    }

    return res
      .status(200)
      .json({
        success: true,
        message: "Subscription Get Successfully.",
        data: getData,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.getSubscriptions = async (req, res) => {
  try {
    const getData = await Subscription.find();

    return res
      .status(200)
      .json({
        success: true,
        message: "Subscriptions Get Successfully.",
        data: getData,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

module.exports.deleteSubscription = async (req, res) => {
  try {
    const { id } = req.params;

    const deleteData = await Subscription.findByIdAndDelete(id);

    if (!deleteData) {
      return res
        .status(404)
        .json({
          success: false,
          message: "Subscription Not Found.",
          data: null,
        });
    }

    return res
      .status(200)
      .json({
        success: true,
        message: "Subscription Deleted Successfully.",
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

    const updatedSubscription = await Subscription.findByIdAndUpdate(
      id,
      { $addToSet: { planDuration: { $each: planDuration } } },
      { new: true },
    );

    return res
      .status(200)
      .json({
        success: true,
        message: "Duration Added Successfully.",
        data: updatedSubscription,
      });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};
