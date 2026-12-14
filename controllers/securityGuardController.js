const SecurityGuard = require("../models/securityGuardModel");
const UserToken = require("../models/fcmTokenModel");
const Officer = require("../models/officersModel");
const NotificationService = require("../services/notificationService");
const response = require("../services/response");
const cloudinary = require("cloudinary").v2;
const { sendApplicationConfirmationEmail, sendNewApplicationNotificationEmail, sendApplicationStatusChangeEmail } = require("../services/emailService");

const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return;
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    console.log(`Deleted from Cloudinary: ${publicId}`, result);
  } catch (e) {
    console.error(`Failed to delete ${publicId} from Cloudinary:`, e);
  }
};

module.exports.create = async (req, res) => {
  try {
    const {
      firstName, middleName, lastName, dateOfBirth, ssn, email, phone,
      address, city, state, zipCode,
      emergencyContact, emergencyPhone, emergencyContactRelationship,
      armedStatus, licenseNumber, licenseExpiry, licenseState,
      previousEmployment, previousSecurityClearance,
      militaryService,
      highSchoolDiploma, collegeEducation, securityTraining,
      firearmsLicense, firstAidCertification, cprCertification,
      hasCriminalHistory, criminalHistoryDetails, fingerprintingCompleted, backgroundCheckAuthorized,
      physicalLimitations, mentalHealthDisclosure, substanceAbuseDisclosure,
      availability,
      references
    } = req.body;

    const existingGuard = await SecurityGuard.findOne({ email });
    if (existingGuard) {
      return res.status(409).json({
        success: false,
        message: "Email address already registered",
        data: null
      });
    }

    const existingLicense = await SecurityGuard.findOne({ licenseNumber });
    if (existingLicense) {
      return res.status(409).json({
        success: false,
        message: "License number already registered",
        data: null
      });
    }

    const files = req.files || [];
    const photoFile = files.find(f => f.fieldname === 'photo');
    const guardCardFile = files.find(f => f.fieldname === 'guardCardDocument');
    const driverLicenseFile = files.find(f => f.fieldname === 'driverLicenseDocument');
    const resumeFile = files.find(f => f.fieldname === 'resume');

    const parseJSON = (str) => {
      try {
        return typeof str === 'string' ? JSON.parse(str) : str;
      } catch {
        return str;
      }
    };

    const newGuard = new SecurityGuard({
      firstName,
      middleName,
      lastName,
      dateOfBirth,
      ssn,
      email,
      phone,
      address,
      city,
      state,
      zipCode,
      emergencyContact,
      emergencyPhone,
      emergencyContactRelationship,
      armedStatus,
      licenseNumber,
      licenseExpiry,
      licenseState,
      photo: photoFile ? photoFile.path : null,
      photoPublicId: photoFile ? photoFile.filename : null,
      guardCardDocument: guardCardFile ? guardCardFile.path : null,
      guardCardDocumentPublicId: guardCardFile ? guardCardFile.filename : null,
      driverLicenseDocument: driverLicenseFile ? driverLicenseFile.path : null,
      driverLicenseDocumentPublicId: driverLicenseFile ? driverLicenseFile.filename : null,
      resume: resumeFile ? resumeFile.path : null,
      resumePublicId: resumeFile ? resumeFile.filename : null,
      previousEmployment: parseJSON(previousEmployment) || [],
      previousSecurityClearance,
      militaryService: parseJSON(militaryService) || { served: false },
      highSchoolDiploma: highSchoolDiploma === 'true' || highSchoolDiploma === true,
      collegeEducation: parseJSON(collegeEducation) || [],
      securityTraining: parseJSON(securityTraining) || [],
      firearmsLicense: parseJSON(firearmsLicense) || { hasLicense: false },
      firstAidCertification: parseJSON(firstAidCertification) || { hasCertification: false },
      cprCertification: parseJSON(cprCertification) || { hasCertification: false },
      hasCriminalHistory: hasCriminalHistory === 'true' || hasCriminalHistory === true,
      criminalHistoryDetails,
      fingerprintingCompleted: fingerprintingCompleted === 'true' || fingerprintingCompleted === true,
      backgroundCheckAuthorized: backgroundCheckAuthorized === 'true' || backgroundCheckAuthorized === true,
      physicalLimitations,
      mentalHealthDisclosure,
      substanceAbuseDisclosure,
      availability: parseJSON(availability) || {},
      references: parseJSON(references) || [],
      status: 'pending'
    });

    const savedGuard = await newGuard.save();

    const applicantName = `${firstName} ${lastName}`;
    sendApplicationConfirmationEmail(email, applicantName).catch(err => {
      console.error("Failed to send confirmation email to applicant:", err);
    });

    sendNewApplicationNotificationEmail(savedGuard.toObject()).catch(err => {
      console.error("Failed to send notification email to admin:", err);
    });

    // firebase notification
    try {
      const adminUsers = await Officer.find({
        role: { $in: ["jobAdmin"] },
      }).select("_id");

      if (adminUsers.length) {
        const adminIds = adminUsers.map((admin) => admin._id);
        const adminTokens = await UserToken.find({
          userId: { $in: adminIds },
        });

        const tokensList = [...new Set(adminTokens.map((t) => t.fcmToken).filter(Boolean))];

        if (tokensList.length) {
          const title = "New Security Guard Application Submitted";
          const body = `${savedGuard.firstName} ${savedGuard.lastName} submitted a new security guard application.`;
          const dataPayload = {
            type: "security_guard_application",
            guardId: savedGuard._id.toString(),
          };
          const link = "https://sbg-job-requests-panel.vercel.app/job-applications?id=" + savedGuard._id.toString();

          await NotificationService.sendToTokens(
            tokensList,
            title,
            body,
            dataPayload,
            link,
          );
        }
      }
    } catch (notifyError) {
      console.error("Admin notification failed:", notifyError);
    }

    return res.status(201).json({
      success: true,
      message: "Security guard registration submitted successfully",
      data: savedGuard
    });

  } catch (error) {
    console.error("Security Guard Create Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null
    });
  }
};

module.exports.getAll = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const { status, armedStatus, search, followUpStatus, city } = req.query;

    let query = {};

    if (status) {
      query.status = status;
    }

    if (armedStatus) {
      query.armedStatus = armedStatus;
    }

    if (followUpStatus) {
      query.followUpStatus = followUpStatus;
    }

    if (city) {
      query.city = { $regex: city, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { licenseNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const count = await SecurityGuard.countDocuments(query);
    const guards = await SecurityGuard.find(query)
      .populate({ path: 'reviewedBy', select: 'firstName lastName' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      message: guards.length ? "Security guards retrieved successfully" : "No security guards found",
      data: guards,
      count,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit)
      }
    });

  } catch (error) {
    console.error("Security Guard GetAll Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null
    });
  }
};

module.exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    const guard = await SecurityGuard.findById(id)
      .populate({ path: 'reviewedBy', select: 'firstName lastName' });

    if (!guard) {
      return res.status(404).json({
        success: false,
        message: "Security guard not found",
        data: null
      });
    }

    return res.status(200).json({
      success: true,
      message: "Security guard retrieved successfully",
      data: guard
    });

  } catch (error) {
    console.error("Security Guard GetById Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null
    });
  }
};

module.exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      firstName, middleName, lastName, dateOfBirth, ssn,
      email, phone, address, city, state, zipCode,
      emergencyContact, emergencyPhone, emergencyContactRelationship,
      armedStatus, licenseNumber, licenseExpiry, licenseState,
      statusNote, previousSecurityClearance, highSchoolDiploma,
      hasCriminalHistory, criminalHistoryDetails, fingerprintingCompleted,
      backgroundCheckAuthorized, physicalLimitations, notes, followUpOthersText,
      mentalHealthDisclosure, substanceAbuseDisclosure, followUpBy, followUpType, followUpStatus, reminderTime, reminderDuration, reminderComment
    } = req.body;

    let militaryService, firearmsLicense, firstAidCertification, cprCertification, availability;
    try {
      militaryService = req.body.militaryService ? JSON.parse(req.body.militaryService) : undefined;
      firearmsLicense = req.body.firearmsLicense ? JSON.parse(req.body.firearmsLicense) : undefined;
      firstAidCertification = req.body.firstAidCertification ? JSON.parse(req.body.firstAidCertification) : undefined;
      cprCertification = req.body.cprCertification ? JSON.parse(req.body.cprCertification) : undefined;
      availability = req.body.availability ? JSON.parse(req.body.availability) : undefined;
    } catch (e) {
      console.error("Error parsing nested JSON fields:", e);
    }

    const guard = await SecurityGuard.findById(id);
    if (!guard) {
      return res.status(404).json({
        success: false,
        message: "Security guard not found",
        data: null
      });
    }

    if (email && email !== guard.email) {
      const existingEmail = await SecurityGuard.findOne({ email, _id: { $ne: id } });
      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: "Email address already exists",
          data: null
        });
      }
    }

    if (licenseNumber && licenseNumber !== guard.licenseNumber) {
      const existingLicense = await SecurityGuard.findOne({ licenseNumber, _id: { $ne: id } });
      if (existingLicense) {
        return res.status(409).json({
          success: false,
          message: "License number already exists",
          data: null
        });
      }
    }

    const files = req.files || [];
    const photoFile = files.find(f => f.fieldname === 'photo');
    const guardCardFile = files.find(f => f.fieldname === 'guardCardDocument');
    const driverLicenseFile = files.find(f => f.fieldname === 'driverLicenseDocument');
    const resumeFile = files.find(f => f.fieldname === 'resume');

    if (photoFile && guard.photoPublicId) {
      await deleteFromCloudinary(guard.photoPublicId);
    }
    if (guardCardFile && guard.guardCardDocumentPublicId) {
      await deleteFromCloudinary(guard.guardCardDocumentPublicId);
    }
    if (driverLicenseFile && guard.driverLicenseDocumentPublicId) {
      await deleteFromCloudinary(guard.driverLicenseDocumentPublicId);
    }
    if (resumeFile && guard.resumePublicId) {
      await deleteFromCloudinary(guard.resumePublicId);
    }

    const updateFields = {
      firstName: firstName || guard.firstName,
      middleName: middleName !== undefined ? middleName : guard.middleName,
      lastName: lastName || guard.lastName,
      dateOfBirth: dateOfBirth || guard.dateOfBirth,
      ssn: ssn !== undefined ? ssn : guard.ssn,
      email: email || guard.email,
      phone: phone || guard.phone,
      address: address !== undefined ? address : guard.address,
      city: city !== undefined ? city : guard.city,
      state: state !== undefined ? state : guard.state,
      zipCode: zipCode !== undefined ? zipCode : guard.zipCode,
      emergencyContact: emergencyContact !== undefined ? emergencyContact : guard.emergencyContact,
      emergencyPhone: emergencyPhone !== undefined ? emergencyPhone : guard.emergencyPhone,
      emergencyContactRelationship: emergencyContactRelationship !== undefined ? emergencyContactRelationship : guard.emergencyContactRelationship,
      armedStatus: armedStatus || guard.armedStatus,
      licenseNumber: licenseNumber || guard.licenseNumber,
      licenseExpiry: licenseExpiry || guard.licenseExpiry,
      licenseState: licenseState !== undefined ? licenseState : guard.licenseState,
      statusNote: statusNote !== undefined ? statusNote : guard.statusNote,
      previousSecurityClearance: previousSecurityClearance !== undefined ? previousSecurityClearance : guard.previousSecurityClearance,
      highSchoolDiploma: highSchoolDiploma !== undefined ? highSchoolDiploma : guard.highSchoolDiploma,
      hasCriminalHistory: hasCriminalHistory !== undefined ? hasCriminalHistory : guard.hasCriminalHistory,
      criminalHistoryDetails: criminalHistoryDetails !== undefined ? criminalHistoryDetails : guard.criminalHistoryDetails,
      fingerprintingCompleted: fingerprintingCompleted !== undefined ? fingerprintingCompleted : guard.fingerprintingCompleted,
      backgroundCheckAuthorized: backgroundCheckAuthorized !== undefined ? backgroundCheckAuthorized : guard.backgroundCheckAuthorized,
      physicalLimitations: physicalLimitations !== undefined ? physicalLimitations : guard.physicalLimitations,
      mentalHealthDisclosure: mentalHealthDisclosure !== undefined ? mentalHealthDisclosure : guard.mentalHealthDisclosure,
      substanceAbuseDisclosure: substanceAbuseDisclosure !== undefined ? substanceAbuseDisclosure : guard.substanceAbuseDisclosure,
      followUpBy: followUpBy || guard.followUpBy,
      notes: notes !== undefined ? notes : guard.notes,
      followUpType: followUpType || guard.followUpType,
      followUpStatus: followUpStatus || guard.followUpStatus,
      reminderTime: reminderTime !== undefined ? reminderTime : guard.reminderTime,
      reminderDuration: reminderDuration !== undefined ? reminderDuration : guard.reminderDuration,
      reminderComment: reminderComment !== undefined ? reminderComment : guard.reminderComment,
      followUpOthersText: followUpOthersText !== undefined ? followUpOthersText : guard.followUpOthersText,

      ...(militaryService && { militaryService }),
      ...(firearmsLicense && { firearmsLicense }),
      ...(firstAidCertification && { firstAidCertification }),
      ...(cprCertification && { cprCertification }),
      ...(availability && { availability }),

      photo: photoFile ? photoFile.path : guard.photo,
      photoPublicId: photoFile ? photoFile.filename : guard.photoPublicId,
      guardCardDocument: guardCardFile ? guardCardFile.path : guard.guardCardDocument,
      guardCardDocumentPublicId: guardCardFile ? guardCardFile.filename : guard.guardCardDocumentPublicId,
      driverLicenseDocument: driverLicenseFile ? driverLicenseFile.path : guard.driverLicenseDocument,
      driverLicenseDocumentPublicId: driverLicenseFile ? driverLicenseFile.filename : guard.driverLicenseDocumentPublicId,
      resume: resumeFile ? resumeFile.path : guard.resume,
      resumePublicId: resumeFile ? resumeFile.filename : guard.resumePublicId,
    };

    const updatedGuard = await SecurityGuard.findByIdAndUpdate(id, updateFields, { new: true });

    return res.status(200).json({
      success: true,
      message: "Security guard updated successfully",
      data: updatedGuard
    });

  } catch (error) {
    console.error("Security Guard Update Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null
    });
  }
};

module.exports.delete = async (req, res) => {
  try {
    const { id } = req.params;

    const guard = await SecurityGuard.findById(id);

    if (!guard) {
      return res.status(404).json({
        success: false,
        message: "Security guard not found",
        data: null
      });
    }

    if (guard.photoPublicId) {
      await deleteFromCloudinary(guard.photoPublicId);
    }
    if (guard.guardCardDocumentPublicId) {
      await deleteFromCloudinary(guard.guardCardDocumentPublicId);
    }
    if (guard.driverLicenseDocumentPublicId) {
      await deleteFromCloudinary(guard.driverLicenseDocumentPublicId);
    }
    if (guard.resumePublicId) {
      await deleteFromCloudinary(guard.resumePublicId);
    }

    await SecurityGuard.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Security guard deleted successfully",
      data: guard
    });

  } catch (error) {
    console.error("Security Guard Delete Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null
    });
  }
};

module.exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, statusNote } = req.body;
    const userData = req.info;

    const guard = await SecurityGuard.findById(id);
    if (!guard) {
      return res.status(404).json({
        success: false,
        message: "Security guard not found",
        data: null
      });
    }

    const updateFields = {
      status,
      statusNote: statusNote || '',
      reviewedBy: userData._id,
      reviewedAt: new Date()
    };

    const updatedGuard = await SecurityGuard.findByIdAndUpdate(id, updateFields, { new: true })
      .populate({ path: 'reviewedBy', select: 'firstName lastName' });

    if (guard.email && (status === 'approved' || status === 'rejected')) {
      const applicantName = `${guard.firstName || ''} ${guard.lastName || ''}`.trim();
      sendApplicationStatusChangeEmail(guard.email, applicantName, status, statusNote)
        .then(() => console.log(`Status change email sent to ${guard.email}`))
        .catch(err => console.error(`Failed to send status change email:`, err.message));
    }

    return res.status(200).json({
      success: true,
      message: `Security guard ${status} successfully`,
      data: updatedGuard
    });

  } catch (error) {
    console.error("Security Guard UpdateStatus Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null
    });
  }
};
