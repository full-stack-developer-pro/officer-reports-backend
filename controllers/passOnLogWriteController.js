const PassOnLog = require("../models/passOnLogWriteModel");
const response = require("../services/response");

module.exports.passOnLogCreate = async (req, res) => {
    try {
        const { postShift, userId, clientSiteId, note, userName, officerFullName, siteName, clientName, adminId, clientId,
              } = req.body;

        const attachments  = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const reportData = new PassOnLog({
            postShift, 
            userId, 
            clientSiteId, 
            note, 
            userName, 
            officerFullName, 
            siteName, 
            clientName, 
            adminId, 
            clientId,
            attachments: attachmentsPaths
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "Pass On Log Create successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.passLogGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await PassOnLog.findById(_id).populate({
            path: "userId",
            select: "firstName"
        });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllPassLog = async (req, res) => {
    try {
        const getData = await PassOnLog.find();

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

module.exports.getAllPassLogByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const getData = await PassOnLog.find({ userId: userId});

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

module.exports.passOnLogUpdate = async (req, res) => {
    try {
        const {_id} = req.params;
        const { isRead } = req.body;

        const reportData = await PassOnLog.findByIdAndUpdate(_id,{
            isRead
        }, { new: true });

        const savedData = await reportData.save();

        return res.status(200).json({ success: true, message: "Pass On Log Updated successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.passLogDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await PassOnLog.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Deleted Successfully.";
            response.data = Data;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

