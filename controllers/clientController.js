const Client = require("../models/clientModel");
const response = require("../services/response");

module.exports.clientAdd = async (req, res) => {
    try {
        const { clientName,companyName, emailAddress, phoneNumber, adminId, emailIncidentsToUsers, isTemporary, isActive, startDateTime } = req.body;

        const newUser = new Client({
            clientName: clientName,
            companyName: companyName,
            adminId: adminId,
            emailAddress: emailAddress,
            phoneNumber: phoneNumber,
            emailIncidentsToUsers: emailIncidentsToUsers,
            isTemporary: isTemporary,
            isActive: isActive,
            startDateTime: startDateTime
        });
        
        const savedUser = await newUser.save();

        return res.status(201).json({ success: true, message: "Client Added successfully", data: savedUser });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.clientUpdate = async (req, res) => {
    try {
        const { _id } = req.params;
        const { clientName, companyName, emailAddress, phoneNumber, emailIncidentsToUsers, isTemporary, isActive, startDateTime } = req.body;

        const updateddata = await Client.findByIdAndUpdate(_id, {
            clientName: clientName,
            companyName: companyName,
            emailAddress: emailAddress,
            phoneNumber: phoneNumber,
            emailIncidentsToUsers: emailIncidentsToUsers,
            isTemporary: isTemporary,
            isActive: isActive,
            startDateTime: startDateTime
        },
            { new: true });

        const savedData = await updateddata.save();

        return res.status(201).json({ success: true, message: "Client Updated successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.getById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Client.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Client Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Client Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error.";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllClients = async (req, res) => {
    try {
        const { isTemporary, isActive } = req.query;
        const matchStage = {};

        if (isTemporary !== undefined) {
            matchStage.isTemporary = isTemporary === "true";
        }

        if (isActive !== undefined && isActive !== "") {
            matchStage.isActive = isActive === "true";
        } else {
            matchStage.isActive = true;
        }

        const totalClients = await Client.countDocuments(matchStage);

        const getData = await Client.aggregate([
            { $match: matchStage },
            {
                $lookup: {
                    from: 'sites',
                    localField: '_id',
                    foreignField: 'clientId',
                    as: 'sites'
                }
            },
            {
                $addFields: {
                    siteCount: { $size: '$sites' }
                }
            },
            {
                $project: {
                    _id: 1,
                    companyName: 1,
                    clientName: 1,
                    displayName: 1,
                    siteCount: 1,
                    emailIncidentsToUsers: 1,
                    emailAddress: 1,
                    phoneNumber: 1,
                    isTemporary: 1,
                    isActive: 1,
                    startDateTime: 1,
                }
            }
        ]);

        if (!getData || getData.length === 0) {
            res.status(200).json({
                success: true,
                message: "Clients Not Found.",
                data: null,
                totalClients: 0
            });
        } else {
            res.status(200).json({
                success: true,
                message: "Clients Get Successfully.",
                data: getData,
                totalClients: totalClients
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null
        });
    }
};

module.exports.clientDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const deletedData = await Client.findByIdAndDelete(_id);

        if (!deletedData || deletedData.length === 0) {
            response.success = false;
            response.message = "Client Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Client Deleted Successfully.";
            response.data = deletedData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error.";
        response.data = null;
        res.status(500).json(response);
    }
}