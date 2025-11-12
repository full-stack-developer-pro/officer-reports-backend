const Vacation = require("../models/vacationRequestModel");
const Schedule = require('../models/scheduleModel');
const Officer = require("../models/officersModel");
const response = require("../services/response");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require("moment");

module.exports.vacationRequestCreate = async (req, res) => {
    try {
        const { reason, emailAddress, phone, startDate, endDate, userId } = req.body;

        // const user = await Officer.findById(userId).select("firstName lastName");

        const reportData = new Vacation({
            reason,
            emailAddress,
            phone,
            startDate,
            endDate,
            userId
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

// module.exports.updateStatus = async (req, res) => {
//   try {
//     const { _id } = req.params;
//     const { vacationRequestStatus } = req.body;

//     const updatedVacation = await Vacation.findByIdAndUpdate(
//       _id,
//       { vacationRequestStatus },
//       { new: true }
//     );

//     if (!updatedVacation) {
//       return res.status(404).json({
//         success: false,
//         msg: "Vacation not found",
//         data: null,
//       });
//     }

//     if (vacationRequestStatus === "Approved") {
//       const { userId, startDate, endDate } = updatedVacation;

//       const start = new Date(startDate);
//       const end = new Date(endDate);

//       const schedules = await Schedule.find({ officerId: userId });

//       for (const schedule of schedules) {
//         const filteredDates = schedule.dates.filter(d => {
//           const currentDate = new Date(d.date);
//           return currentDate < start || currentDate > end;
//         });

//         if (filteredDates.length !== schedule.dates.length) {
//           schedule.dates = filteredDates;
//           await schedule.save();
//         }
//       }
//     }

//     return res.status(200).json({
//       success: true,
//       msg: "Vacation status updated successfully",
//       data: updatedVacation,
//     });

//   } catch (error) {
//     console.error(error);
//     return res.status(500).json({
//       success: false,
//       msg: "Internal Server Error",
//       data: null,
//     });
//   }
// };

module.exports.updateStatus = async (req, res) => {
    try {
        const { _id } = req.params;
        const { vacationRequestStatus } = req.body;

        const updatedData = await Vacation.findByIdAndUpdate(_id, {
            vacationRequestStatus
        }, { new: true });

        if (!updatedData) {
            return res.status(404).json({
                success: false,
                msg: "Vacation Not Found.",
                data: null
            })
        } else {
            return res.status(200).json({
                success: true,
                msg: "Vacation Status Updated Successfully.",
                data: updatedData
            })
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            msg: "Internal Server Error",
            data: null
        })
    }
}

module.exports.downloadFile = async (req, res) => {
    try {
        const vacationReport = await Vacation.find()
        .populate({
            path: 'userId',
            select: 'firstName lastName',
        });

        const vacationData = vacationReport.map((vacation) => ({
            Date_Entered: moment(vacation.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
            Officer_Name: vacation.userId
            ? `${vacation.userId.firstName} ${vacation.userId.lastName || ''}`.trim()
            : 'N/A',
            Info: vacation.reason || 'N/A',
            Status: vacation.vacationRequestStatus || 'N/A',
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(vacationData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Vacation Report");

        const filePath = path.join(__dirname, "../uploads", `Vacation_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Vacation_Report.xlsx", (err) => {
            if (err) {
                res.status(500).send("Error downloading the file.");
            } else {
                fs.unlinkSync(filePath);
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
        });
    }
};