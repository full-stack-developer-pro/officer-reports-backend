const User = require("../models/officersModel");
const response = require("../services/response");
const bcryptService = require('../services/bcryptService');
const jwtService = require('../services/jwtService');

module.exports.siteUserCreate = async (req, res) => {
    try {
        const { clientId, assignSiteIds, firstName, lastName, emailAddress, phoneNumber,
             userName, password, confirmPassword, role } = req.body;

        if (password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match", data: null });
        }

        const existingUser = await User.findOne({ userName });
        if (existingUser) {
            response.success = false;
            response.message = "UserName already exists";
            response.data = null;
            return res.status(409).send(response);
        }

        const existingUserEmail = await User.findOne({ emailAddress });
        if (existingUserEmail) {
            response.success = false;
            response.message = "Email address already exists";
            response.data = null;
            return res.status(409).send(response);
        }

        const hashedPassword = await bcryptService.hashPassword(password);

        const newUser = new User({
            clientId: clientId,
            assignSiteIds: assignSiteIds,
            firstName: firstName,
            lastName: lastName,
            emailAddress: emailAddress,
            phoneNumber: phoneNumber,
            userName: userName,
            password: hashedPassword,
            role: role
        });
        const savedUser = await newUser.save();

        return res.status(201).json({ success: true, message: "User Add successfully", data: savedUser });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.userGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await User.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "User Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "User Get Successfully.";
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

module.exports.getAllUsers = async (req, res) => {
    try {
        const { role } = req.query;

        let query = {};

        if (role) {
            query.role = role;
        }

        const getData = await User.find(query);

        if (!getData || getData.length === 0) {
            response.success = true;
            response.message = "Users Not Found.";
            response.data = null;
            res.status(200).json(response);
        } else {
            response.success = true;
            response.message = "Users Get Successfully.";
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

module.exports.getAllUsersBySiteId = async (req, res) => {
    try {
        const { role } = req.query;
        const { assignSiteIds } = req.params;

        const siteIdsArray = assignSiteIds.split(','); 

        let query = { assignSiteIds: { $in: siteIdsArray } };

        if (role) {
            query.role = role;
        }

        const getData = await User.find(query);

        const response = {};

        if (!getData || getData.length === 0) {
            response.success = true;
            response.message = "Users Not Found.";
            response.data = null;
            response.count = 0;
        } else {
            response.success = true;
            response.message = "Users Get Successfully.";
            response.data = getData;
            response.count = getData.length;
        }

        return res.status(200).json(response);
    } catch (error) {
        const response = {
            success: false,
            message: "Internal Server Error",
            data: null,
            error: error.message
        };
        return res.status(500).json(response);
    }
};



module.exports.userDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await User.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "User Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "User Deleted Successfully.";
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

module.exports.changePassword = async (req, res) => {
    try {
        const { _id } = req.params;
        const { newPassword, confirmPassword } = req.body;

        const userData = await User.findById(_id);

        const response = {};

        if (!userData) {
            response.success = false;
            response.message = "User not found.";
            response.data = null;
            return res.status(400).json(response);
        }
        if (newPassword === confirmPassword) {
            const hashedPassword = await bcryptService.hashPassword(newPassword);

            const updatedPassword = await User.findByIdAndUpdate(_id, { password: hashedPassword }, { new: true });

            if (updatedPassword) {
                response.success = true;
                response.message = "Password updated successfully.";
                response.data = updatedPassword;
                return res.status(200).json(response);
            } else {
                response.success = false;
                response.message = "Password could not be updated.";
                response.data = null;
                return res.status(400).json(response);
            }
        } else {
            response.success = false;
            response.message = "New password and confirm password do not match.";
            response.data = null;
            return res.status(400).json(response);
        }
    } catch (error) {
        const response = {
            success: false,
            message: "Internal server error.",
            data: null,
        };
        return res.status(500).json(response);
    }
};

module.exports.userUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { firstName, lastName, emailAddress, phoneNumber } = req.body;

        const updatedData = await User.findByIdAndUpdate(
            id,
            { firstName, lastName, emailAddress, phoneNumber },
            { new: true, runValidators: true }
        );

        if (!updatedData) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "User updated successfully.",
            data: updatedData,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};