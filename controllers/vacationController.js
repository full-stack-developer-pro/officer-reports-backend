const Vacation = require("../models/vacationRequestModel");
const Schedule = require('../models/scheduleModel');
const response = require("../services/response");
const moment = require("moment");
const { sendVacationRequestNotification } = require("../services/emailService");

module.exports.vacationRequestCreate = async (req, res) => {
    try {
        const { reason, emailAddress, phone, startDate, endDate, userId } = req.body;

        const reportData = new Vacation({
            reason,
            emailAddress,
            phone,
            startDate,
            endDate,
            userId
        });

        const savedData = await reportData.save();

        try {
            const adminEmail = "teamsupport@securitybasegroup.com";
            await sendVacationRequestNotification(adminEmail, savedData);
        } catch (emailError) {
            console.error("Error sending vacation request notification email:", emailError);
        }

        return res.status(201).json({ success: true, message: "vacation details submitted.", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.vacationGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Vacation.findById(_id)
            .populate({
                path: "userId",
                select: "firstName lastName",
            });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            return res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Get Successfully.";
            response.data = getData;
            return res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        return res.status(500).json(response);
    }
}

exports.getAllVacations = async (req, res) => {
  try {
    const today = moment().format("YYYY-MM-DD");

    const upcoming = await Vacation.find({
      isDeleted: false,
      endDate: { $gte: today }
    })
      .populate("userId", "firstName lastName")
      .sort({ startDate: 1 })
      .lean();

    const past = await Vacation.find({
      isDeleted: false,
      endDate: { $lt: today }
    })
      .populate("userId", "firstName lastName")
      .sort({ startDate: -1 })
      .lean();

    const vacationRequests = [
      ...upcoming.map(item => ({
        ...item,
        requestType: "upcoming"
      })),
      ...past.map(item => ({
        ...item,
        requestType: "past"
      }))
    ];

    return res.status(200).json({
      success: true,
      message: "Data retrieved successfully.",
      data: vacationRequests
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong.",
      error: error.message
    });
  }
};

module.exports.getAllVacationsByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const getData = await Vacation.find({ userId: userId });

        if (!getData || getData.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Data retrieved successfully.",
                data: getData,
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.updateStatus = async (req, res) => {
  try {
    const { _id } = req.params;
    const { vacationRequestStatus } = req.body;

    const updatedVacation = await Vacation.findByIdAndUpdate(
      _id,
      { vacationRequestStatus },
      { new: true }
    );

    if (!updatedVacation) {
      return res.status(404).json({
        success: false,
        msg: "Vacation not found",
        data: null,
      });
    }

    if (vacationRequestStatus === "Approved") {
      const { userId, startDate, endDate } = updatedVacation;

      const start = new Date(startDate);
      const end = new Date(endDate);

      const schedules = await Schedule.find({ officerId: userId });

      for (const schedule of schedules) {
        const filteredDates = schedule.dates.filter(d => {
          const currentDate = new Date(d.date);
          return currentDate < start || currentDate > end;
        });

        if (filteredDates.length !== schedule.dates.length) {
          schedule.dates = filteredDates;
          await schedule.save();
        }
      }
    }

    return res.status(200).json({
      success: true,
      msg: "Vacation status updated successfully",
      data: updatedVacation,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      msg: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.deleteVacation = async (req, res) => {
    try {
        const { _id } = req.params;
        const deletedVacation = await Vacation.findByIdAndDelete(_id);

        if (!deletedVacation) {
            return res.status(404).json({
                success: false,
                message: "Vacation not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Vacation deleted successfully.",
            data: deletedVacation,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};