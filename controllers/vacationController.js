const Vacation = require("../models/vacationRequestModel");
const Officer = require("../models/officersModel");
const response = require("../services/response");

module.exports.vacationRequestCreate = async (req, res) => {
    try {
        const { reason, emailAddress, phone, startDate, endDate, userId, vacationRequestStatusId } = req.body;

       // const user = await Officer.findById(userId).select("firstName lastName");
        
        const reportData = new Vacation({
            reason, 
            emailAddress, 
            phone, 
            startDate, 
            endDate, 
            userId, 
            vacationRequestStatusId
        });

        const savedData = await reportData.save();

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

module.exports.getAllVacations = async (req, res) => {
    try {
        const getData = await Vacation.find()
                        .populate({
                            path: "userId",
                            select: "firstName lastName"
                        });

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

module.exports.getAllVacationsByUserId = async (req, res) => {
    try {
        const {userId} = req.params;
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