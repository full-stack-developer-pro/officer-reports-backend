const Client = require("../models/clientModel");
const response = require("../services/response");

module.exports.clientAdd = async (req, res) => {
    try {
        const { companyName, customerId, emailIncidentsToUsers } = req.body;

        const newUser = new Client({
            companyName: companyName,
            customerId: customerId,
            emailIncidentsToUsers: emailIncidentsToUsers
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
        const { companyName, emailIncidentsToUsers } = req.body;

        const updateddata = await Client.findByIdAndUpdate(_id, {
            companyName: companyName,
            emailIncidentsToUsers: emailIncidentsToUsers
        },
            { new: true });

        const savedData = await updateddata.save();

        return res.status(201).json({ success: true, message: "Client Updated successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.getById = async (req,res) => {
    try {
        const {_id} = req.params;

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

module.exports.getAllClients = async (req,res) => {
    try {
        const getData = await Client.find();

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Clients Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Clients Get Successfully.";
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

module.exports.clientDelete = async (req,res) => {
    try {
        const {_id} = req.params;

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