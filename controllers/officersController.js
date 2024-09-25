const Officer = require("../models/officersModel");
const response = require("../services/response");
const bcryptService = require('../services/bcryptService');
const jwtService = require('../services/jwtService');

module.exports.officerCreate = async (req, res) => {
    try {
        const { clientId, assignSiteIds, isSupervisor, firstName, lastName, emailAddress, phoneNumber, address1, address2, city, companyName,
            state, postalCode, country, pushoverKey, customerSourceId, userName, password, confirmPassword } = req.body;

        if (password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match", data: null });
        }

        const existingUser = await Officer.findOne({ userName });
        if (existingUser) {
            response.success = false;
            response.message = "UserName already exists";
            response.data = null;
            return res.status(409).send(response);
        }

        const hashedPassword = await bcryptService.hashPassword(password);

        const newUser = new Officer({
            clientId: clientId,
            assignSiteIds: assignSiteIds,
            isSupervisor: isSupervisor,
            firstName: firstName,
            lastName: lastName,
            emailAddress: emailAddress,
            phoneNumber: phoneNumber,
            companyName: companyName,
            address1: address1,
            address2: address2,
            city: city,
            state: state,
            postalCode: postalCode,
            pushoverKey: pushoverKey,
            country: country,
            customerSourceId: customerSourceId,
            userName: userName,
            password: hashedPassword,
        });
        const savedUser = await newUser.save();

        return res.status(201).json({ success: true, message: "Officer Add successfully", data: savedUser });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.login = async (req, res) => {
    try {
        const { userName, password } = req.body;
        const userData = await Officer.findOne({ userName });

        if (userData) {
            const passwordMatch = await bcryptService.comparePasswords(password, userData.password);

            if (passwordMatch) {
                const userToken = await jwtService.createJwt(userData);

                response.success = true;
                response.message = 'Officer Login Successfully';
                response.data = { userData, accessToken: userToken };
                return res.status(200).send(response);
            } else {
                response.success = false;
                response.message = 'Invalid password';
                response.data = null;
                return res.status(401).send(response);
            }
        } else {
            response.success = false;
            response.message = 'The user name or password provided is incorrect.';
            response.data = null;
            return res.status(400).send(response);
        }
    } catch (error) {
        console.log(error);
        response.success = false;
        response.message = 'Internal Server Error';
        response.data = null;
        return res.status(500).json(response);
    }
};

module.exports.officerGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Officer.findById(_id)
                      .populate({
                        path: "assignSiteIds",
                        select: "siteName clientId",
                        populate: {
                            path: "clientId", 
                            select: "companyName"  
                        }
                      });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Officer Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Officer Get Successfully.";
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

module.exports.getAllOfficers = async (req, res) => {
    try {
        const getData = await Officer.find();

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Officers Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Officers Get Successfully.";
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

module.exports.officerDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await Officer.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Officer Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Officer Deleted Successfully.";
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
        const { oldPassword, newPassword, confirmPassword } = req.body;

        const userData = await Officer.findById(_id);

        if (!userData || userData.length === 0) {
            response.success = false;
            response.message = "Provide Credentials are not correct.";
            response.data = null;
            res.status(400).json(response);
        }

        const matchPassword = await bcryptService.comparePasswords(oldPassword, userData.password);

        if (matchPassword) {
            if (newPassword === confirmPassword) {
                const hashedPassword = await bcryptService.hashPassword(newPassword);
                const updatedPassword = await Officer.findByIdAndUpdate(_id, { password: hashedPassword });

                if (updatedPassword) {
                    response.success = true;
                    response.message = "Password Updated Successfully.";
                    response.data = updatedPassword;
                    res.status(200).json(response);
                } else {
                    response.success = true;
                    response.message = "Password Not Updated.";
                    response.data = updatedPassword;
                    res.status(400).json(response);
                }
            } else {
                response.success = false;
                response.message = "New Password and Confirm Password do not match.";
                response.data = null;
                res.status(400).json(response);
            }
        } else {
            response.success = false;
            response.message = "Please provide correct Old password.";
            response.data = null;
            res.status(500).json(response);
        }

    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error.";
        response.data = null;
        res.status(500).json(response);
    }
}