const Officer = require("../models/officersModel");
const response = require("../services/response");
const bcryptService = require('../services/bcryptService');
const jwtService = require('../services/jwtService');

module.exports.officerCreate = async (req, res) => {
    try {
        const {
            clientId, employeeNumber, assignSiteIds, isSupervisor, firstName, lastName, emailAddress, phoneNumber, address1, address2, city, companyName,
            state, postalCode, country, pushoverKey, customerSourceId, userName, password, confirmPassword,
            timeZoneId, payrollEmployeeNumber, overtimePaidWeekly, overtimePaidDaily, overtime2PaidDaily, role,
            apply7ConsecDayRule, overtimeWeeklyAfterHrs, overtimeDailyAfterHrs, overtime2DailyAfterHrs, payRate, payRateOvertime, payRateOvertime2
        } = req.body;

        if (password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match", data: null });
        }

        const userData = req.info;

        const existingUser = await Officer.findOne({ userName });
        if (existingUser) {
            return res.status(409).json({ success: false, message: "UserName already exists", data: null });
        }

        const existingUserEmail = await Officer.findOne({ emailAddress });
        if (existingUserEmail) {
            return res.status(409).json({ success: false, message: "Email address already exists", data: null });
        }

        if (role === "admin") {
            const existingAdmin = await Officer.findOne({ role: "admin" });
            if (existingAdmin) {
                return res.status(401).json({ success: false, message: `Bad request: You cannot register with ${role}.`, data: null });
            }
        }

        const hashedPassword = await bcryptService.hashPassword(password);

        const files = req.files.filter(file => file.fieldname.startsWith('documentFile['));

        const documentDetails = [];

        const docNames = req.body.documentName || [];
        const docNumbers = req.body.documentNumber || [];
        const startDates = req.body.startDate || [];
        const expiryDates = req.body.expiryDate || [];

        const totalDocs = Array.isArray(docNames) ? docNames.length : 0;

        for (let i = 0; i < totalDocs; i++) {
            documentDetails.push({
                documentName: Array.isArray(docNames) ? docNames[i] : docNames,
                documentNumber: Array.isArray(docNumbers) ? docNumbers[i] : docNumbers,
                startDate: Array.isArray(startDates) ? startDates[i] : startDates,
                expiryDate: Array.isArray(expiryDates) ? expiryDates[i] : expiryDates,
                documentFile: files[i] ? files[i] : null
            });
        }

        const newUser = new Officer({
            clientId,
            adminId: userData._id,
            employeeNumber,
            assignSiteIds,
            isSupervisor,
            firstName,
            lastName,
            emailAddress,
            phoneNumber,
            companyName,
            address1,
            address2,
            city,
            state,
            postalCode,
            pushoverKey,
            country,
            customerSourceId,
            userName,
            password: hashedPassword,
            timeZoneId,
            payrollEmployeeNumber,
            overtimePaidWeekly,
            overtimePaidDaily,
            overtime2PaidDaily,
            apply7ConsecDayRule,
            overtimeWeeklyAfterHrs,
            overtimeDailyAfterHrs,
            overtime2DailyAfterHrs,
            payRate,
            payRateOvertime,
            payRateOvertime2,
            role,
            documentDetails
        });

        const savedUser = await newUser.save();

        return res.status(201).json({ success: true, message: "Officer added successfully", data: savedUser });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

// module.exports.officerCreate = async (req, res) => {
//     try {
//         const { clientId, employeeNumber, assignSiteIds, isSupervisor, firstName, lastName, emailAddress, phoneNumber, address1, address2, city, companyName,
//             state, postalCode, country, pushoverKey, customerSourceId, userName, password, confirmPassword,
//             timeZoneId, payrollEmployeeNumber, overtimePaidWeekly, overtimePaidDaily, overtime2PaidDaily, role,
//             apply7ConsecDayRule, overtimeWeeklyAfterHrs, overtimeDailyAfterHrs, overtime2DailyAfterHrs, payRate, payRateOvertime, payRateOvertime2 } = req.body;

//         if (password !== confirmPassword) {
//             return res.status(400).json({ success: false, message: "Passwords do not match", data: null });
//         }
//         const userData = req.info;

//         const existingUser = await Officer.findOne({ userName });
//         if (existingUser) {
//             response.success = false;
//             response.message = "UserName already exists";
//             response.data = null;
//             return res.status(409).send(response);
//         }

//         const existingUserEmail = await Officer.findOne({ emailAddress });
//         if (existingUserEmail) {
//             response.success = false;
//             response.message = "Email address already exists";
//             response.data = null;
//             return res.status(409).send(response);
//         }

//         if (role === "admin") {
//             const existingAdmin = await Officer.findOne({ role: { $in: ["admin"] } });
//             if (existingAdmin) {
//                 response.success = false;
//                 response.message = `Bad request : You can not register with ${role}.`;
//                 response.data = null;
//                 return res.status(401).send(response);
//             }
//         }

//         const hashedPassword = await bcryptService.hashPassword(password);

//         const documentDetails = [];
//         const { documentName, documentNumber, startDate, expiryDate } = req.body;
//         const files = req.files['documentFile'] || [];

//         if (Array.isArray(documentName)) {
//             for (let i = 0; i < documentName.length; i++) {
//                 documentDetails.push({
//                     documentName: documentName[i],
//                     documentNumber: documentNumber[i],
//                     documentFile: files[i] ? { url: files[i].path, public_id: files[i].filename } : {},
//                     startDate: startDate[i],
//                     expiryDate: expiryDate[i]
//                 });
//             }
//         }

//         const newUser = new Officer({
//             clientId: clientId,
//             adminId: userData._id,
//             employeeNumber: employeeNumber,
//             assignSiteIds: assignSiteIds,
//             isSupervisor: isSupervisor,
//             firstName: firstName,
//             lastName: lastName,
//             emailAddress: emailAddress,
//             phoneNumber: phoneNumber,
//             companyName: companyName,
//             address1: address1,
//             address2: address2,
//             city: city,
//             state: state,
//             postalCode: postalCode,
//             pushoverKey: pushoverKey,
//             country: country,
//             customerSourceId: customerSourceId,
//             userName: userName,
//             password: hashedPassword,
//             timeZoneId: timeZoneId,
//             payrollEmployeeNumber: payrollEmployeeNumber,
//             overtimePaidWeekly: overtimePaidWeekly,
//             overtimePaidDaily: overtimePaidDaily,
//             overtime2PaidDaily: overtime2PaidDaily,
//             apply7ConsecDayRule: apply7ConsecDayRule,
//             overtimeWeeklyAfterHrs: overtimeWeeklyAfterHrs,
//             overtimeDailyAfterHrs: overtimeDailyAfterHrs,
//             overtime2DailyAfterHrs: overtime2DailyAfterHrs,
//             payRate: payRate,
//             payRateOvertime: payRateOvertime,
//             payRateOvertime2: payRateOvertime2,
//             role: role,
//             documentDetails
//         });
//         const savedUser = await newUser.save();

//         return res.status(201).json({ success: true, message: "Officer Add successfully", data: savedUser });
//     } catch (error) {
//         console.error(error);
//         return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
//     }
// };

module.exports.officerUpdate = async (req, res) => {
    try {
        const { _id } = req.params;
        const {
            firstName, lastName, employeeNumber, companyName, isSupervisor, emailAddress, phoneNumber, pushoverKey, address1, address2,
            city, state, postalCode, country, assignSiteIds, timeZoneId, payrollEmployeeNumber, overtimePaidWeekly, overtimePaidDaily, overtime2PaidDaily,
            apply7ConsecDayRule, overtimeWeeklyAfterHrs, overtimeDailyAfterHrs, overtime2DailyAfterHrs, payRate, payRateOvertime, payRateOvertime2, userName
        } = req.body;

        const existingUserName = await Officer.findOne({ userName, _id: { $ne: _id } });
        if (existingUserName) {
            return res.status(400).json({ success: false, message: 'UserName already exists.' });
        }

        const existingEmail = await Officer.findOne({ emailAddress, _id: { $ne: _id } });
        if (existingEmail) {
            return res.status(400).json({ success: false, message: 'Email Address already exists.' });
        }

        const officer = await Officer.findById(_id);
        if (!officer) {
            return res.status(404).json({ success: false, message: 'Officer not found' });
        }

        const updateFields = {
            firstName,
            lastName,
            employeeNumber,
            isSupervisor,
            emailAddress,
            phoneNumber,
            pushoverKey,
            address1,
            address2,
            city,
            state,
            postalCode,
            country,
            assignSiteIds,
            timeZoneId,
            payrollEmployeeNumber,
            overtimePaidWeekly,
            overtimePaidDaily,
            overtime2PaidDaily,
            apply7ConsecDayRule,
            overtimeWeeklyAfterHrs,
            overtimeDailyAfterHrs,
            overtime2DailyAfterHrs,
            payRate,
            payRateOvertime,
            payRateOvertime2,
            userName,
            companyName
        };

        if (req.body.documentName || req.body.documentNumber) {

            const files = req.files.filter(file => file.fieldname.startsWith('documentFile['));
            const fileMap = {};

            files.forEach(file => {
                const match = file.fieldname.match(/documentFile\[(\d+)\]/);
                if (match) {
                    const index = parseInt(match[1]);
                    fileMap[index] = file;
                }
            });

            const documentDetails = [];

            const docNames = req.body.documentName || [];
            const docNumbers = req.body.documentNumber || [];
            const startDates = req.body.startDate || [];
            const expiryDates = req.body.expiryDate || [];

            const totalDocs = Array.isArray(docNames) ? docNames.length : (docNames ? 1 : 0);

            for (let i = 0; i < totalDocs; i++) {
                documentDetails.push({
                    documentName: Array.isArray(docNames) ? docNames[i] : docNames,
                    documentNumber: Array.isArray(docNumbers) ? docNumbers[i] : docNumbers,
                    startDate: Array.isArray(startDates) ? startDates[i] : startDates,
                    expiryDate: Array.isArray(expiryDates) ? expiryDates[i] : expiryDates,
                    documentFile: fileMap[i] ? fileMap[i] : (officer.documentDetails[i] ? officer.documentDetails[i].documentFile : null)
                });
            }

            updateFields.documentDetails = documentDetails;
        }

        const updatedData = await Officer.findByIdAndUpdate(_id, updateFields, { new: true });

        return res.status(200).json({ success: true, message: "Data updated successfully", data: updatedData });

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
            response.message = 'provided username or password is incorrect.';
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
        const { role } = req.query;

        let query = {};

        if (role) {
            query.role = role;
        }

        const count = await Officer.countDocuments(query);

        const getData = await Officer.find(query);

        if (!getData || getData.length === 0) {
            res.status(200).json({
                success: true,
                message: "Officers Not Found.",
                data: null,
                count: 0
            });
        } else {
            res.status(200).json({
                success: true,
                message: "Officers Get Successfully.",
                data: getData,
                count: count
            });
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getSuperviser = async (req, res) => {
    try {
        const { role, isSupervisor } = req.query;

        let query = {};

        if (role) {
            query.role = role;
        }
        if (isSupervisor) {
            query.isSupervisor = isSupervisor;
        }

        const getData = await Officer.find(query);

        if (!getData || getData.length === 0) {
            res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            res.status(200).json({
                success: true,
                message: "Supervisors Get Successfully.",
                data: getData,
            });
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
            return res.status(400).json(response);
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
                    return res.status(200).json(response);
                } else {
                    response.success = true;
                    response.message = "Password Not Updated.";
                    response.data = updatedPassword;
                    return res.status(400).json(response);
                }
            } else {
                response.success = false;
                response.message = "New Password and Confirm Password do not match.";
                response.data = null;
                return res.status(400).json(response);
            }
        } else {
            response.success = false;
            response.message = "Please provide correct Old password.";
            response.data = null;
            return res.status(400).json(response);
        }

    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error.";
        response.data = null;
        return res.status(500).json(response);
    }
}

module.exports.getCCRUsers = async (req, res) => {
    try {
        const { adminId } = req.params;
        const { role } = req.query;

        let query = { adminId };

        if (role) {
            query.role = role;
        }
        const getData = await Officer.find(query);

        if (!getData || getData.length === 0) {
            res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            res.status(200).json({
                success: true,
                message: "Users Get Successfully.",
                data: getData,
            });
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}