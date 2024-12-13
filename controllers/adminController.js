const Admin = require("../models/officersModel");
const bcryptService = require('../services/bcryptService');
const response = require('../services/response');
const jwtService = require('../services/jwtService');
const crypto = require('crypto');
const emailService = require("../services/emailService");
const mongoose = require("mongoose");
const Daily_Activity_Report = require("../models/dailyActivityReportModel");
const Field_Inspection_Report = require("../models/fieldInspectionModel");
const Incedent_Report = require("../models/incidentReportModel");
const Maintenance_Report = require("../models/maintenanceReportModel");
const Parking_Violation_Report = require("../models/parkingViolationModel");
const PassOnLog = require("../models/passOnLogWriteModel");
const Truck_Log_Report = require("../models/truckCheckInModel");
const Temperature_Report = require("../models/temperatureLogModel");
const Visitor_Report = require("../models/visitorModel");


module.exports.signUp = async (req, res) => {
  try {
    const { firstName, lastName, emailAddress, phoneNumber, company, address1, address2, city,
      state, postalCode, country, numberOfEmployees, howDidYouFindUs, userName, password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match", data: null });
    }

    const existingUser = await Admin.findOne({ userName });
    if (existingUser) {
      response.success = false;
      response.message = "UserName already exists";
      response.data = null;
      return res.status(409).send(response);
    }

    const hashedPassword = await bcryptService.hashPassword(password);

    const newUser = new Admin({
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

    return res.status(201).json({ success: true, message: "Admin Sign up successfully", data: savedUser });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
  }
};


module.exports.login = async (req, res) => {
  try {
    const { userName, password } = req.body;
    const userData = await Admin.findOne({ userName });

    if (userData) {
      const passwordMatch = await bcryptService.comparePasswords(password, userData.password);

      if (passwordMatch) {
        const userToken = await jwtService.createJwt(userData);

        response.success = true;
        response.message = 'Admin Login Successfully';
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

module.exports.adminGetById = async (req, res) => {
  try {
    const { _id } = req.params;

    const getData = await Admin.findById(_id)

    if (!getData || getData.length === 0) {
      response.success = false;
      response.message = "Admin Not Found.";
      response.data = null;
      res.status(404).json(response);
    } else {
      response.success = true;
      response.message = "Admin Get Successfully.";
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


module.exports.updateAdmin = async (req, res) => {
  try {
    const userId = req.params.id;
    const {
      firstName, lastName, emailAddress, phoneNumber, company, address1, address2, city,
      state, postalCode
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
    };

    const existingUser = await Admin.findOne({ emailAddress, _id: { $ne: userId } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email address already exists in another account.",
        data: null
      });
    }

    const updatedUser = await Admin.findByIdAndUpdate(userId, updateFields, { new: true });

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'Admin not found', data: null });
    }

    return res.status(200).json({
      success: true,
      message: 'Admin updated successfully',
      data: updatedUser
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
      data: null
    });
  }
};

module.exports.forgotUserName = async (req, res) => {
  try {
    const { email } = req.body;

    const officer = await Admin.findOne({ emailAddress: email });

    if (!officer) {
      return res.status(404).json({ message: 'User not found with the provided email address. Please enter the email address associated with your account.' });
    }

    const subject = 'Your Username';
    const text = `Hello ${officer.firstName},\n\nYour username is: ${officer.userName}\n\nRegards,\nSupport Team`;

    await emailService.sendEmail(officer.emailAddress, subject, text);

    res.status(200).json({ message: 'Username has been sent to your email address.' });
  } catch (error) {
    res.status(500).json({ message: 'An error occurred while processing your request.' });
  }
};

module.exports.forgotPassword = async (req, res) => {
  try {
    const { userName } = req.body;
    const user = await Admin.findOne({ userName });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found', data: null });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiration = Date.now() + 15 * 60 * 1000;

    user.resetPasswordToken = otp;
    user.resetPasswordExpires = otpExpiration;

    await user.save();

    const emailText = `You are receiving this because you (or someone else) have requested the reset of the password for your account.\n\n` +
      `Your OTP code is: ${otp}. Please verify.\n\n` +
      `This OTP is valid for 15 minutes. If you did not request this, please ignore this email and your password will remain unchanged.\n`;

    await emailService.sendEmail(user.emailAddress, 'Password Reset OTP', emailText);

    res.status(200).json({ success: true, message: 'Password reset OTP sent successfully', data: null });
  } catch (error) {
    console.log(error)
    return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
  }
};

module.exports.resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match', data: null });
    }

    const user = await Admin.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'OTP is invalid or has expired', data: null });
    }

    const hashedPassword = await bcryptService.hashPassword(password, 10);
    user.password = hashedPassword;

    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    return res.status(200).json({ success: true, message: 'Password has been reset successfully', data: null });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
  }
};


// module.exports.filterSiteActivityReports = async (req, res) => {
//   try {
//     const { clientId, clientSiteId, officerId, fromDate, toDate } = req.body;

//     const matchFilters = {
//       ...(officerId && { officerId: new mongoose.Types.ObjectId(officerId) }),
//       ...(fromDate &&
//         toDate && {
//         date: {
//           $gte: new Date(fromDate),
//           $lte: new Date(toDate),
//         },
//       }),
//     };

//     const reportModels = [
//       Field_Inspection_Report,
//       Daily_Activity_Report,
//       Incedent_Report,
//       Maintenance_Report,
//       Parking_Violation_Report,
//       PassOnLog,
//       Truck_Log_Report,
//       Temperature_Report,
//       Visitor_Report,
//     ];

//     const promises = reportModels.map((model) =>
//       model.aggregate([
//         {
//           $lookup: {
//             from: "sites",
//             localField: "clientSiteId",
//             foreignField: "_id",
//             as: "siteDetails",
//           },
//         },
//         { $unwind: "$siteDetails" },
//         {
//           $lookup: {
//             from: "clients",
//             localField: "siteDetails.clientId",
//             foreignField: "_id",
//             as: "clientDetails",
//           },
//         },
//         { $unwind: { path: "$clientDetails", preserveNullAndEmptyArrays: true } },
//         {
//           $lookup: {
//             from: "officers",
//             localField: "userId",
//             foreignField: "_id",
//             as: "officerDetails",
//           },
//         },
//         { $unwind: { path: "$officerDetails", preserveNullAndEmptyArrays: true } },
//         {
//           $match: {
//             ...matchFilters,
//             ...(clientId && {
//               "siteDetails.clientId": new mongoose.Types.ObjectId(clientId),
//             }),
//             ...(clientSiteId && {
//               clientSiteId: new mongoose.Types.ObjectId(clientSiteId),
//             }),
//           },
//         },
//         {
//           $group: {
//             _id: {
//               client: "$siteDetails.clientId",
//               site: "$clientSiteId",
//               officer: "$userId",
//               activity: "$activityType",
//             },
//             count: { $sum: 1 },
//             client: { $first: "$clientDetails.companyName" },
//             siteName: { $first: "$siteDetails.siteName" },
//             officerName: {
//               $first: {
//                 $concat: ["$officerDetails.firstName", " ", "$officerDetails.lastName"],
//               },
//             },
//             activityName: { $first: "$activityType" },
//           },
//         },
//         {
//           $project: {
//             _id: 0,
//             client: { $ifNull: ["$client", "Unknown"] },
//             site: "$siteName",
//             officer: { $ifNull: ["$officerName", "Unknown"] },
//             activity: { $ifNull: ["$activityName", "Unknown"] },
//             count: 1,
//           },
//         },
//       ])
//     );

//     const results = await Promise.all(promises);

//     res.json({
//       success: true,
//       data: results.flat(),
//     });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };

module.exports.filterSiteActivityReports = async (req, res) => {
  try {
    const { clientId, clientSiteId, officerId, fromDate, toDate } = req.body;

    const matchFilters = {
      ...(officerId && { officerId: new mongoose.Types.ObjectId(officerId) }),
      ...(fromDate &&
        toDate && {
        date: {
          $gte: new Date(fromDate),
          $lte: new Date(toDate),
        },
      }),
    };

    const reportModels = [
      Field_Inspection_Report,
      Daily_Activity_Report,
      Incedent_Report,
      Maintenance_Report,
      Parking_Violation_Report,
      PassOnLog,
      Truck_Log_Report,
      Temperature_Report,
      Visitor_Report,
    ];

    const promises = reportModels.map((model) =>
      model.aggregate([
        {
          $lookup: {
            from: "sites",
            localField: "clientSiteId",
            foreignField: "_id",
            as: "siteDetails",
          },
        },
        { $unwind: "$siteDetails" },
        {
          $lookup: {
            from: "clients",
            localField: "siteDetails.clientId",
            foreignField: "_id",
            as: "clientDetails",
          },
        },
        { $unwind: { path: "$clientDetails", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "officers",
            localField: "userId",
            foreignField: "_id",
            as: "officerDetails",
          },
        },
        { $unwind: { path: "$officerDetails", preserveNullAndEmptyArrays: true } },
        {
          $match: {
            ...matchFilters,
            ...(clientId && {
              "siteDetails.clientId": new mongoose.Types.ObjectId(clientId),
            }),
            ...(clientSiteId && {
              clientSiteId: new mongoose.Types.ObjectId(clientSiteId),
            }),
          },
        },
        {
          $group: {
            _id: {
              client: "$siteDetails.clientId",
              site: "$clientSiteId",
              officer: "$userId",
            },
            activities: {
              $push: {
                activity: "$activityType",
                count: { $sum: 1 },
              },
            },
            client: { $first: "$clientDetails.companyName" },
            siteName: { $first: "$siteDetails.siteName" },
            officerName: {
              $first: {
                $concat: ["$officerDetails.firstName", " ", "$officerDetails.lastName"],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            client: { $ifNull: ["$client", "N/A"] },
            site: "$siteName",
            officer: { $ifNull: ["$officerName", "N/A"] },
            activities: 1,
          },
        },
      ])
    );

    const results = await Promise.all(promises);

    res.json({
      success: true,
      data: results.flat(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


module.exports.adminCompanyInfoAdd = async (req, res) => {
  try {
    const { _id } = req.params;
    const { companyName, address1, address2, city, state, postalCode, country, firstDayOfWeek } = req.body;
    const companyLogo = req.file;

    const existingData = await Admin.findById(_id);
    if (!existingData) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        data: null
      });
    }

    existingData.companyName = companyName || existingData.companyName;
    existingData.address1 = address1 || existingData.address1;
    existingData.address2 = address2 || existingData.address2;
    existingData.city = city || existingData.city;
    existingData.state = state || existingData.state;
    existingData.postalCode = postalCode || existingData.postalCode;
    existingData.country = country || existingData.country;
    existingData.firstDayOfWeek = firstDayOfWeek || existingData.firstDayOfWeek;

    if (companyLogo) {
      existingData.companyLogo = {
        _id: new mongoose.Types.ObjectId(),
        path: companyLogo.path,
        url: `/uploads/${companyLogo.filename}`,
        uploadedDate: new Date().toISOString(),
      };
    }

    await existingData.save();

    response.success = true;
    response.message = 'User company information updated successfully.';
    response.data = existingData;
    res.status(200).json(response);
  } catch (error) {
    response.success = false;
    response.message = 'Internal Server Error';
    response.data = null;
    res.status(500).json(response);
  }
};

module.exports.removeCompanyLogo = async (req, res) => {
  try {
      const { adminId, logoId } = req.params;

      const existingData = await Admin.findById(adminId);
      if (!existingData) {
          return res.status(404).json({
              success: false,
              message: "User not found",
              data: null
          });
      }

      if (existingData.companyLogo && existingData.companyLogo._id.toString() === logoId) {
          existingData.companyLogo = null;
          await existingData.save();

          return res.status(200).json({
              success: true,
              message: 'logo removed successfully.',
              data: existingData
          });
      } else {
          return res.status(400).json({
              success: false,
              message: 'No matching company logo to remove',
              data: null
          });
      }
  } catch (error) {
      res.status(500).json({
          success: false,
          message: 'Internal Server Error',
          data: null
      });
  }
};
