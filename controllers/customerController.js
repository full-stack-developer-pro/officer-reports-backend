const User = require("../models/customerModel");
const bcryptService = require('../services/bcryptService');
const response = require('../services/response');
const jwtService = require('../services/jwtService');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const emailService = require("../services/emailService");

module.exports.signUp = async (req, res) => {
    try {
        const { firstName, lastName, emailAddress, phoneNumber, company, address1, address2, city,
             state, postalCode, country, numberOfEmployees, howDidYouFindUs, userName, password, confirmPassword } = req.body;

        if (password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match", data: null });
        }

        const existingUser = await User.findOne({ emailAddress });
        if (existingUser) {
            response.success = false;
            response.message = "Email address already exists";
            response.data = null;
            return res.status(409).send(response);
        }

        const hashedPassword = await bcryptService.hashPassword(password);
        const userUUID = uuidv4();

        const newUser = new User({
            uuid: userUUID,
            firstName: firstName,
            lastName: lastName,
            emailAddress: emailAddress,
            phoneNumber: phoneNumber,
            company: company,
            address1: address1,
            address2: address2,
            city: city,
            state: state,
            postalCode: postalCode,
            numberOfEmployees: numberOfEmployees,
            country: country,
            howDidYouFindUs: howDidYouFindUs,
            userName: userName,
            password: hashedPassword,
        });
        const savedUser = await newUser.save();

        return res.status(201).json({ success: true, message: "User signed up successfully", data: savedUser });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.login = async (req, res) => {
    try {
        const { userName, password } = req.body;
        const userData = await User.findOne({ userName });

        if (userData) {
            const passwordMatch = await bcryptService.comparePasswords(password, userData.password);

            if (passwordMatch) {
                const userToken = await jwtService.createJwt(userData);

                response.success = true;
                response.message = 'User Login Successfully';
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
            response.message = 'User Not Found';
            response.data = null;
            return res.status(404).send(response);
        }
    } catch (error) {
        console.log(error);
        response.success = false;
        response.message = 'Internal Server Error';
        response.data = null;
        return res.status(500).json(response);
    }
};


module.exports.updateUser = async (req, res) => {
    try {
        const userId = req.params.id;
        const {
            firstName, lastName, emailAddress, phoneNumber, company, address1, address2, city,
            state, postalCode, country, numberOfEmployees, howDidYouFindUs, userName
        } = req.body;

        const updateFields = {
            ...(firstName && { firstName }),
            ...(lastName && { lastName }),
            ...(emailAddress && { emailAddress }),
            ...(phoneNumber && { phoneNumber }),
            ...(company && { company }),
            ...(address1 && { address1 }),
            ...(address2 && { address2 }),
            ...(city && { city }),
            ...(state && { state }),
            ...(postalCode && { postalCode }),
            ...(country && { country }),
            ...(numberOfEmployees && { numberOfEmployees }),
            ...(howDidYouFindUs && { howDidYouFindUs }),
            ...(userName && { userName }),
        };

        const existingUser = await User.findOne({ emailAddress });
        if (existingUser) {
            response.success = false;
            response.message = "Email address already exists";
            response.data = null;
            return res.status(409).send(response);
        }

        const updatedUser = await User.findByIdAndUpdate(userId, updateFields, { new: true });

        if (!updatedUser) {
            return res.status(404).json({ success: false, message: 'User not found', data: null });
        }

        return res.status(200).json({ success: true, message: 'User updated successfully', data: updatedUser });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.forgotPassword = async (req, res) => {
    try {
        const { emailAddress } = req.body;
        const user = await User.findOne({ emailAddress });

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found', data: null });
        }

        const token = crypto.randomBytes(20).toString('hex');
        const tokenExpiration = Date.now() + 3600000;

        user.resetPasswordToken = token;
        user.resetPasswordExpires = tokenExpiration;

        await user.save();

        const resetUrl = `http://127.0.0.1:5500/validatorModels/password.html/${token}`;
        const emailText = `You are receiving this because you (or someone else) have requested the reset of the password for your account.\n\n` +
            `Please click on the following link, or paste this into your browser to complete the process:\n\n` +
            `${resetUrl}\n\n` +
            `If you did not request this, please ignore this email and your password will remain unchanged.\n`;

        await emailService.sendEmail(user.emailAddress, 'Password Reset', emailText);

        res.status(200).json({ success: true, message: 'Password reset email sent successfully', data: null });
    } catch (error) {
        console.error('Error in forgotPassword API:', error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password, confirmPassword } = req.body;

        if (password !== confirmPassword) {
            return res.status(400).json({ success: false, message: 'Passwords do not match', data: null });
        }

        const user = await User.findOne({
            resetPasswordToken: token,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ success: false, message: 'Password reset token is invalid or has expired', data: null });
        }

        const hashedPassword = await bcryptService.hash(password, 10);
        user.password = hashedPassword;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        return res.status(200).json({ success: true, message: 'Password has been reset successfully', data: null });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};