const Officer = require("../models/officersModel");
const Schedule = require("../models/scheduleModel");
const OfficerFire = require("../models/fireOfficerModel");
const OfficerPhotos = require("../models/officerPhotosModel");
const response = require("../services/response");
const bcryptService = require("../services/bcryptService");
const jwtService = require("../services/jwtService");
const ClockInOut = require("../models/clockInOutModel");
const Vacation = require("../models/vacationRequestModel");
const { sendEmail } = require("../services/emailService");
const UserToken = require("../models/fcmTokenModel");
const WorkorderSign = require("../models/workorderSignModel");
const moment = require("moment-timezone");
const mongoose = require("mongoose");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");

module.exports.officerCreate = async (req, res) => {
  try {
    const {
      clientId,
      hireDate,
      assignSiteIds,
      isSupervisor,
      firstName,
      lastName,
      emailAddress,
      phoneNumber,
      address1,
      address2,
      city,
      companyName,
      state,
      postalCode,
      country,
      pushoverKey,
      customerSourceId,
      userName,
      password,
      confirmPassword,
      notes,
      organizationId,
      timeZoneId,
      payrollEmployeeNumber,
      overtimePaidWeekly,
      overtimePaidDaily,
      overtime2PaidDaily,
      role,
      isPermanent,
      organizationGroup,
      apply7ConsecDayRule,
      overtimeWeeklyAfterHrs,
      overtimeDailyAfterHrs,
      overtime2DailyAfterHrs,
      payRate,
      payRateOvertime,
      payRateOvertime2,
      isArmed
    } = req.body;

    const normalizedGroup = organizationGroup === "" ? null : organizationGroup;

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
        data: null,
      });
    }

    const userData = req.info;

    const existingUser = await Officer.findOne({ userName });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "UserName already exists",
        data: null,
      });
    }

    if (emailAddress && emailAddress.trim() !== "") {
      const existingUserEmail = await Officer.findOne({ emailAddress });
      if (existingUserEmail) {
        return res.status(409).json({
          success: false,
          message: "Email address already exists",
          data: null,
        });
      }
    }

    if (role === "admin") {
      const existingAdmin = await Officer.findOne({ role: "admin" });
      if (existingAdmin) {
        return res.status(401).json({
          success: false,
          message: `Bad request: You cannot register with ${role}.`,
          data: null,
        });
      }
    }

    const lastOfficer = await Officer.findOne()
      .sort({ createdAt: -1 })
      .select("employeeNumber");
    let newEmployeeNumber;

    if (lastOfficer && lastOfficer.employeeNumber) {
      const lastNumber =
        parseInt(lastOfficer.employeeNumber.replace(/\D/g, "")) || 0;
      newEmployeeNumber = `EMP${String(lastNumber + 1).padStart(4, "0")}`;
    } else {
      newEmployeeNumber = "EMP0001";
    }

    const hashedPassword = await bcryptService.hashPassword(password);

    const profileImageFile = req.files.find(
      (file) => file.fieldname === "profileImage",
    );

    const fixedDocuments = [
      "handbook",
      "i9",
      "w4",
      "employeeRecord",
      "anti_harassment",
      "zero_tolerance",
    ];
    const fixedDocumentFiles = {};
    fixedDocuments.forEach((field) => {
      fixedDocumentFiles[field] = req.files.find(
        (file) => file.fieldname === field,
      ) || null;
    });

    const files = req.files.filter((file) =>
      file.fieldname.startsWith("documentFile["),
    );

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
        documentFile: files[i] ? files[i] : null,
      });
    }

    const newUser = new Officer({
      clientId,
      adminId: userData._id,
      employeeNumber: newEmployeeNumber,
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
      organizationId,
      documentDetails,
      hireDate,
      notes,
      isPermanent,
      isArmed,
      organizationGroup: normalizedGroup,
      profileImage: profileImageFile,
      ...fixedDocumentFiles
    });

    const savedUser = await newUser.save();

    return res.status(201).json({
      success: true,
      message: "Officer added successfully",
      data: savedUser,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error", data: null });
  }
};

module.exports.officerUpdate = async (req, res) => {
  try {
    const { _id } = req.params;
    const {
      firstName,
      hireDate,
      lastName,
      employeeNumber,
      companyName,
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
      isPermanent,
      apply7ConsecDayRule,
      overtimeWeeklyAfterHrs,
      overtimeDailyAfterHrs,
      overtime2DailyAfterHrs,
      payRate,
      payRateOvertime,
      payRateOvertime2,
      userName,
      isActive,
      notes,
      organizationGroup,
      isArmed,
      anti_harassment_sign,
      anti_harassment_signed_date,
      zero_tolerance_sign,
      zero_tolerance_signed_date
    } = req.body;

    const normalizedGroup = organizationGroup === "" ? null : organizationGroup;

    const existingUserName = await Officer.findOne({
      userName,
      _id: { $ne: _id },
    });
    if (existingUserName) {
      return res
        .status(400)
        .json({ success: false, message: "UserName already exists." });
    }

    if (emailAddress) {
      const existingEmail = await Officer.findOne({
        emailAddress,
        _id: { $ne: _id },
      });
      if (existingEmail) {
        return res
          .status(400)
          .json({ success: false, message: "Email Address already exists." });
      }
    }

    const officer = await Officer.findById(_id);
    if (!officer) {
      return res
        .status(404)
        .json({ success: false, message: "Officer not found" });
    }

    const updateFields = {
      firstName,
      lastName,
      hireDate,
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
      companyName,
      isActive,
      isPermanent,
      organizationGroup: normalizedGroup,
      notes,
      isArmed,
      anti_harassment_sign,
      anti_harassment_signed_date,
      zero_tolerance_sign,
      zero_tolerance_signed_date
    };

    const updateQuery = { $set: updateFields };

    if (
      req.body.organizationId === null ||
      req.body.organizationId === "null" ||
      req.body.organizationId === ""
    ) {
      updateQuery.$set.organizationId = null;
    } else if (req.body.organizationId !== undefined) {
      updateQuery.$set.organizationId = req.body.organizationId;
    }

    const files = req.files || [];

    const profileImageFile = files.find((f) => f.fieldname === "profileImage");
    updateQuery.$set.profileImage = profileImageFile || officer.profileImage;

    const fixedDocuments = ["handbook", "i9", "w4", "employeeRecord", "anti_harassment", "zero_tolerance"];
    fixedDocuments.forEach((field) => {
      const file = files.find((f) => f.fieldname === field);
      updateQuery.$set[field] = file || officer[field];
    });

    if (req.body.documentDetails === "[]") {
      updateQuery.$set.documentDetails = [];
    } else if (req.body.documentName || req.body.documentNumber) {
      const docFiles = files.filter((f) =>
        f.fieldname.startsWith("documentFile["),
      );

      const fileMap = {};
      docFiles.forEach((file) => {
        const match = file.fieldname.match(/documentFile\[(\d+)\]/);
        if (match) fileMap[parseInt(match[1])] = file;
      });

      const docNames = req.body.documentName || [];
      const docNumbers = req.body.documentNumber || [];
      const startDates = req.body.startDate || [];
      const expiryDates = req.body.expiryDate || [];

      const totalDocs = Array.isArray(docNames) ? docNames.length : 1;
      const documentDetails = [];

      for (let i = 0; i < totalDocs; i++) {
        documentDetails.push({
          documentName: Array.isArray(docNames) ? docNames[i] : docNames,
          documentNumber: Array.isArray(docNumbers)
            ? docNumbers[i] || null
            : docNumbers || null,
          startDate: Array.isArray(startDates)
            ? startDates[i] || null
            : startDates || null,
          expiryDate: Array.isArray(expiryDates)
            ? expiryDates[i] || null
            : expiryDates || null,
          documentFile: fileMap[i] || null,
        });
      }

      updateQuery.$set.documentDetails = documentDetails;
    } else {
      updateQuery.$set.documentDetails = officer.documentDetails;
    }

    const updatedData = await Officer.findByIdAndUpdate(_id, updateQuery, {
      new: true,
    });

    if (updatedData.isActive === false) {
      await Schedule.updateMany(
        { officerId: _id },
        { $set: { status: false } }
      );
    }

    return res.status(200).json({
      success: true,
      message: "Data updated successfully",
      data: updatedData,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
  }
};

module.exports.login = async (req, res) => {
  try {
    const { userName, password } = req.body;
    const userData = await Officer.findOne({
      userName,
      role: { $ne: "admin" },
    });

    if (!userData) {
      response.success = false;
      response.message = "Provided username or password is incorrect.";
      response.data = null;
      return res.status(400).send(response);
    }

    if (userData.isActive === false) {
      response.success = false;
      response.message =
        "Your account is deactivated. Please contact the administrator.";
      response.data = null;
      return res.status(403).send(response);
    }

    if (userData) {
      const passwordMatch = await bcryptService.comparePasswords(
        password,
        userData.password,
      );

      if (passwordMatch) {
        const userToken = await jwtService.createJwt(userData);

        response.success = true;
        response.message = "Officer Login Successfully";
        response.data = { userData, accessToken: userToken };
        return res.status(200).send(response);
      } else {
        response.success = false;
        response.message = "Invalid password";
        response.data = null;
        return res.status(400).send(response);
      }
    } else {
      response.success = false;
      response.message = "provided username or password is incorrect.";
      response.data = null;
      return res.status(400).send(response);
    }
  } catch (error) {
    console.log(error);
    response.success = false;
    response.message = "Internal Server Error";
    response.data = null;
    return res.status(500).json(response);
  }
};

module.exports.officerGetById = async (req, res) => {
  try {
    const { _id } = req.params;

    const getData = await Officer.findById(_id).populate({
      path: "assignSiteIds",
      select: "siteName clientId",
      populate: {
        path: "clientId",
        select: "companyName",
      },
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
};

module.exports.getAllOfficers = async (req, res) => {
  try {
    const {
      role,
      isActive,
      isPermanent,
      organizationGroup,
      search,
    } = req.query;
    const dropdown = req.query.dropdown === "true";
    const includeSignatures = !dropdown && req.query.signatures === "true";
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(Number.parseInt(req.query.limit, 10) || 20, 1);

    let query = {};

    if (role) {
      query.role = role;
    }

    if (isActive === "true" || isActive === "false") {
      query.isActive = isActive === "true";
    }

    if (isPermanent === "true" || isPermanent === "false") {
      query.isPermanent = isPermanent === "true";
    }

    if (organizationGroup) {
      query.organizationGroup = organizationGroup;
    }

    if (typeof search === "string" && search.trim()) {
      const trimmedSearch = search.trim();
      const escapeRegex = (value) =>
        value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = new RegExp(escapeRegex(trimmedSearch), "i");
      const words = trimmedSearch.split(/\s+/).filter(Boolean);

      const orConditions = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { userName: searchRegex },
        { emailAddress: searchRegex },
        { phoneNumber: searchRegex },
      ];

      if (words.length > 1) {
        orConditions.push({
          $and: words.map((word) => {
            const wordRegex = new RegExp(escapeRegex(word), "i");
            return {
              $or: [{ firstName: wordRegex }, { lastName: wordRegex }],
            };
          }),
        });
      }

      query.$or = orConditions;
    }

    let officerQuery = Officer.find(query);

    if (!includeSignatures) {
      officerQuery = officerQuery.select(
        "-officerSign -anti_harassment_sign -zero_tolerance_sign",
      );
    }

    officerQuery = officerQuery.populate({
      path: "organizationId",
      select: "firstName",
    });

    if (!dropdown) {
      officerQuery = officerQuery.skip((page - 1) * limit).limit(limit);
    }

    const [totalCount, officers] = await Promise.all([
      Officer.countDocuments(query),
      officerQuery.lean(),
    ]);

    res.status(200).json({
      success: true,
      message: officers.length
        ? "Officers Get Successfully."
        : "Officers Not Found.",
      data: officers,
      count: totalCount,
      totalCount,
      ...(dropdown
        ? {}
        : {
            currentPage: page,
            totalPages: Math.ceil(totalCount / limit),
          }),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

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
};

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

    const matchPassword = await bcryptService.comparePasswords(
      oldPassword,
      userData.password,
    );

    if (matchPassword) {
      if (newPassword === confirmPassword) {
        const hashedPassword = await bcryptService.hashPassword(newPassword);
        const updatedPassword = await Officer.findByIdAndUpdate(_id, {
          password: hashedPassword,
        });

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
};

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
};

module.exports.officerDelete = async (req, res) => {
  try {
    const { _id } = req.params;
    const officer = await Officer.findById(_id);

    if (!officer) {
      return res
        .status(404)
        .json({ success: false, message: "Officer Not Found", data: null });
    }

    await deleteEmailThreadsByContext(officer._id, ["Officer"]);
    const deletedOfficer = await Officer.findByIdAndDelete(officer._id);

    if (!deletedOfficer) {
      return res
        .status(404)
        .json({ success: false, message: "Officer Not Found", data: null });
    }

    await ClockInOut.deleteMany({ userId: _id });
    await Vacation.deleteMany({ userId: _id });
    await Schedule.deleteMany({ officerId: _id });
    // await Schedule.updateMany(
    //   { officerId: _id },
    //   { $set: { isOfficerDeleted: true } }
    // );

    return res.status(200).json({
      success: true,
      message: "Officer Deleted Successfully",
      data: deletedOfficer,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error", data: null });
  }
};

module.exports.organizationDelete = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedOrganization = await Officer.findById({ id });

    if (!deletedOrganization) {
      return res.status(404).json({
        success: false,
        message: "Organization Not Found",
        data: null,
      });
    }
    await Officer.deleteMany({ organizationId: id });

    return res.status(200).json({
      success: true,
      message: "Organization Deleted Successfully",
      data: deletedOrganization,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error", data: null });
  }
};

module.exports.officerFire = async (req, res) => {
  try {
    const { userId, hireDate, actionDate, reasonsForAction, comments } =
      req.body;

    const officerFire = new OfficerFire({
      userId,
      hireDate,
      actionDate,
      reasonsForAction,
      comments,
      actionType: "fire"
    });

    const savedOfficerFire = await officerFire.save();

    await Officer.findByIdAndUpdate(userId, { isActive: false, isFired: true });

    await Schedule.deleteMany({ officerId: userId });

    return res.status(201).json({
      success: true,
      message: "Officer Fire Record Created Successfully",
      data: savedOfficerFire,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error", data: null });
  }
};

module.exports.officerRehire = async (req, res) => {
  try {
    const { userId, hireDate, comments } =
      req.body;

    const officerRehire = new OfficerFire({
      userId,
      hireDate,
      comments,
      actionType: "rehire"
    });

    const savedOfficerRehire = await officerRehire.save();

    await Officer.findByIdAndUpdate(userId, { isActive: true, isFired: false });

    return res.status(201).json({
      success: true,
      message: "Officer Rehired Successfully",
      data: savedOfficerRehire,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error", data: null });
  }
};

module.exports.getFiredOfficers = async (req, res) => {
  try {
    const firedOfficers = await Officer.find({ isFired: true, isActive: false }).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Fired Officers Retrieved Successfully",
      data: firedOfficers,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getOfficerFiredHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const firedHistory = await OfficerFire.find({ userId })
      .populate("userId", "firstName lastName emailAddress employeeNumber")
      .sort({ actionDate: -1 });

    return res.status(200).json({
      success: true,
      message: "Fired History Retrieved Successfully",
      data: firedHistory,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

module.exports.forgotPassword = async (req, res) => {
  try {
    const { officerId } = req.body;

    if (!officerId) {
      return res.status(400).json({
        success: false,
        message: "Officer ID is required",
      });
    }

    const officer = await Officer.findById(officerId);
    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found",
      });
    }

    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    officer.resetPasswordOTP = otp;
    officer.resetPasswordOTPExpires = otpExpires;
    await officer.save();

    const subject = "Officer Password Reset OTP - Security Base Group";
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Officer Password Reset OTP</h1>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <div style="background: white; padding: 20px; border-radius: 5px;">
            <h3 style="color: #333;">Hello Admin,</h3>
            <p>You have requested to reset password for officer:</p>
            <div style="background: #f0f0f0; padding: 15px; border-radius: 5px; margin: 15px 0;">
              <p style="margin: 5px 0;"><strong>Officer:</strong> ${officer.firstName} ${officer.lastName}</p>
              <p style="margin: 5px 0;"><strong>Email:</strong> ${officer.emailAddress}</p>
              <p style="margin: 5px 0;"><strong>Employee ID:</strong> ${officer.employeeNumber}</p>
            </div>
            <p>Use the OTP below to verify this action:</p>
            <div style="text-align: center; margin: 30px 0;">
              <div style="font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 5px;">
                ${otp}
              </div>
            </div>
            <p style="color: #666; font-size: 14px;">
              This OTP will expire in 10 minutes. If you didn't request this reset, please secure your account.
            </p>
          </div>
        </div>
        <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
          Security Base Group - Admin System
        </div>
      </div>
    `;

    const adminEmail = "teamsupport@securitybasegroup.com";
    //const adminEmail = "gurleenkaur58881@gmail.com"
    try {
      await sendEmail(adminEmail, subject, htmlContent);

      return res.status(200).json({
        success: true,
        message: "OTP sent to admin email address",
      });
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
      return res.status(500).json({
        success: false,
        message: "Failed to send OTP email",
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports.verifyOTP = async (req, res) => {
  try {
    const { otp, newPassword, confirmPassword } = req.body;

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New password and confirm password do not match",
      });
    }

    const officer = await Officer.findOne({ resetPasswordOTP: otp });
    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found",
      });
    }

    if (!officer.resetPasswordOTP || !officer.resetPasswordOTPExpires) {
      return res.status(400).json({
        success: false,
        message: "OTP not requested or expired",
      });
    }

    if (officer.resetPasswordOTPExpires < new Date()) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired",
      });
    }

    if (officer.resetPasswordOTP !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    const hashedPassword = await bcryptService.hashPassword(newPassword);

    officer.password = hashedPassword;
    officer.resetPasswordOTP = undefined;
    officer.resetPasswordOTPExpires = undefined;
    await officer.save();

    const subject = "Officer Password Reset Successful - Security Base Group";
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%); color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Password Reset Successful</h1>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <div style="background: white; padding: 20px; border-radius: 5px;">
            <h3 style="color: #333;">Hello Admin,</h3>
            <p>You have successfully reset the password for officer:</p>
            <div style="background: #e8f5e8; padding: 15px; border-radius: 5px; margin: 15px 0;">
              <p style="margin: 5px 0;"><strong>Officer:</strong> ${officer.firstName} ${officer.lastName}</p>
              <p style="margin: 5px 0;"><strong>Email:</strong> ${officer.emailAddress}</p>
              <p style="margin: 5px 0;"><strong>Employee ID:</strong> ${officer.employeeNumber}</p>
            </div>
            <div style="background: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #ffc107;">
              <p style="margin: 0; color: #856404;">
                <strong>Note:</strong> The officer will need to use the new password for their next login.
              </p>
            </div>
          </div>
        </div>
        <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
          Security Base Group - Admin System
        </div>
      </div>
    `;

    const adminEmail = "teamsupport@securitybasegroup.com";
    try {
      await sendEmail(adminEmail, subject, htmlContent);
    } catch (emailError) {
      console.error("Confirmation email failed:", emailError);
    }

    return res.status(200).json({
      success: true,
      message: "Officer password reset successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports.officersGetByOrganization = async (req, res) => {
  try {
    const loggedOrganization = req.info;

    const { isActive, isPermanent } = req.query;

    let query = {
      organizationId: loggedOrganization._id,
    };

    if (isActive === "true" || isActive === "false") {
      query.isActive = isActive === "true";
    } else {
      query.isActive = true;
    }

    if (isPermanent !== undefined) {
      query.isPermanent = isPermanent;
    }

    const count = await Officer.countDocuments(query);
    const getData = await Officer.find(query).populate({
      path: "organizationId",
      select: "firstName",
    });

    if (!getData.length) {
      return res.status(200).json({
        success: true,
        message: "Officers Not Found.",
        data: [],
        count: 0,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Officers Get Successfully.",
      data: getData,
      count,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getOfficersWithSchedules = async (req, res) => {
  try {
    const schedules = await Schedule.find({ isOfficerDeleted: false })
      .distinct("officerId");

    const officers = await Officer.find({ _id: { $in: schedules } })
      .populate("assignSiteIds", "siteName")
      .select("firstName lastName employeeNumber phoneNumber emailAddress isActive");

    if (!officers.length) {
      return res.status(200).json({
        success: true,
        message: "No officers with schedules found.",
        data: [],
        count: 0,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Officers with schedules retrieved successfully.",
      data: officers,
      count: officers.length,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.saveFCMToken = async (req, res) => {
  const { token } = req.body;
  const userId = req.info._id;

  if (!userId || !token) {
    return res.status(400).json({ error: 'Missing userId or token' });
  }

  try {
    await UserToken.findOneAndUpdate(
      { userId },
      { fcmToken: token },
      { upsert: true, new: true }
    );
    res.status(200).json({ success: true, message: 'Token saved successfully' });
  } catch (error) {
    console.error('Error saving token:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports.officerPhotos = async (req, res) => {
  try {
    const userId = req.info._id;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded",
        data: null,
      });
    }

    const photos = req.files.map((file) => ({
      fieldname: file.fieldname,
      filename: file.filename,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path,
    }));

    const officerPhotoBucket = new OfficerPhotos({
      userId,
      photos,
    });

    const savedPhotos = await officerPhotoBucket.save();

    return res.status(201).json({
      success: true,
      message: "Photos uploaded successfully",
      data: savedPhotos,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getOfficerPhotos = async (req, res) => {
  try {
    const userId = req.params.userId;
    const photoBucket = await OfficerPhotos.findOne({ userId })
      .populate("userId", "firstName lastName emailAddress employeeNumber")
      .sort({ createdAt: -1 });

    if (!photoBucket) {
      return res.status(404).json({
        success: false,
        message: "No photos found for this officer",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Photos retrieved successfully",
      data: photoBucket,
    });
  }

  catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.signToWorkOrder = async (req, res) => {
  try {
    const { workOrderId, sign } = req.body;

    const workorderSign = new WorkorderSign({
      workOrderId,
      officerId: req.info._id,
      sign,
      signDate: new Date(),
    });

    const savedSign = await workorderSign.save();

    return res.status(201).json({
      success: true,
      message: "Work order signature saved successfully",
      data: savedSign,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getWorkOrderSignature = async (req, res) => {
  try {
    const userId = req.info._id;
    const signatures = await WorkorderSign.find({ officerId: userId })
      .populate("workOrderId", "content")
      .populate("officerId", "firstName lastName");

    if (!signatures.length) {
      return res.status(404).json({
        success: false,
        message: "No signatures found for this officer",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Signatures retrieved successfully",
      data: signatures,
    });
  }
  catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getOfficersBySite = async (req, res) => {
  try {
    const { siteId } = req.params;
    const { dateTime, nearbyMinutes } = req.body;

    if (!dateTime) {
      return res.status(400).json({
        success: false,
        message: "dateTime is required",
      });
    }

    const windowMinutes = Number(nearbyMinutes);
    if (
      nearbyMinutes === undefined ||
      nearbyMinutes === null ||
      nearbyMinutes === "" ||
      !Number.isFinite(windowMinutes) ||
      windowMinutes < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "nearbyMinutes must be a non-negative number",
      });
    }

    const fakeUTC = moment.utc(dateTime);

    const minTime = fakeUTC.clone().subtract(windowMinutes, "minutes").toDate();
    const maxTime = fakeUTC.clone().add(windowMinutes, "minutes").toDate();

    const schedules = await Schedule.aggregate([
      {
        $match: {
          siteId: new mongoose.Types.ObjectId(siteId),
        },
      },
      {
        $unwind: "$dates",
      },
      {
        $match: {
          $or: [
            {
              "dates.startDateTime": {
                $gte: minTime,
                $lte: maxTime,
              },
            },
            {
              "dates.endDateTime": {
                $gte: minTime,
                $lte: maxTime,
              },
            },
          ],
        },
      },
    ]);

    if (!schedules.length) {
      return res.status(200).json({
        success: true,
        message: "No schedules found.",
        data: [],
      });
    }

    const endingShifts = schedules.filter((s) => {
      const end = new Date(s.dates.endDateTime);

      return end >= minTime && end <= maxTime;
    });

    const matchedOfficerIds = [];

    for (const endingShift of endingShifts) {
      const endingTime = new Date(
        endingShift.dates.endDateTime
      ).getTime();

      const hasNextShift = schedules.some((s) => {
        return (
          new Date(s.dates.startDateTime).getTime() === endingTime);
      });

      if (!hasNextShift) {
        continue;
      }

      const matchingShift = await ClockInOut.findOne({
        userId: endingShift.officerId,
        clientSiteId: siteId,
      });

      if (!matchingShift) {
        continue;
      }

      matchedOfficerIds.push(endingShift.officerId.toString());
    }

    if (!matchedOfficerIds.length) {
      return res.status(200).json({
        success: true,
        message: "No concurrent shifts found.",
        data: [],
      });
    }

    const uniqueOfficerIds = [
      ...new Set(matchedOfficerIds),
    ];

    const activeSessions = await require("../models/activeStatusModel").find({
      userId: { $in: uniqueOfficerIds },
      isActive: true,
    }).select("userId");

    const activeOfficerIds = [...new Set(activeSessions.map((entry) => entry.userId.toString()))];

    const officers = await Officer.find({
      _id: { $in: activeOfficerIds },
    })
      .select(
        "firstName lastName employeeNumber emailAddress phoneNumber isActive"
      )
      .populate("assignSiteIds", "siteName");

    return res.status(200).json({
      success: true,
      message: "Concurrent shifts found successfully.",
      data: officers,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};