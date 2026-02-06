const SecurityGuard = require("../models/securityGuardModel");
const response = require("../services/response");
const cloudinary = require("cloudinary").v2;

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
      firstName, lastName, dateOfBirth, email, phone,
      address, city, state, zipCode,
      emergencyContact, emergencyPhone,
      armedStatus, licenseNumber, licenseExpiry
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

    const newGuard = new SecurityGuard({
      firstName,
      lastName,
      dateOfBirth,
      email,
      phone,
      address,
      city,
      state,
      zipCode,
      emergencyContact,
      emergencyPhone,
      armedStatus,
      licenseNumber,
      licenseExpiry,
      photo: photoFile ? photoFile.path : null,
      photoPublicId: photoFile ? photoFile.filename : null,
      guardCardDocument: guardCardFile ? guardCardFile.path : null,
      guardCardDocumentPublicId: guardCardFile ? guardCardFile.filename : null,
      driverLicenseDocument: driverLicenseFile ? driverLicenseFile.path : null,
      driverLicenseDocumentPublicId: driverLicenseFile ? driverLicenseFile.filename : null,
      status: 'pending'
    });

    const savedGuard = await newGuard.save();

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
    const { status, armedStatus, search } = req.query;

    let query = {};

    if (status) {
      query.status = status;
    }

    if (armedStatus) {
      query.armedStatus = armedStatus;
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
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: guards.length ? "Security guards retrieved successfully" : "No security guards found",
      data: guards,
      count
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
      firstName, lastName, dateOfBirth, email, phone,
      address, city, state, zipCode,
      emergencyContact, emergencyPhone,
      armedStatus, licenseNumber, licenseExpiry
    } = req.body;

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

    if (photoFile && guard.photoPublicId) {
      await deleteFromCloudinary(guard.photoPublicId);
    }
    if (guardCardFile && guard.guardCardDocumentPublicId) {
      await deleteFromCloudinary(guard.guardCardDocumentPublicId);
    }
    if (driverLicenseFile && guard.driverLicenseDocumentPublicId) {
      await deleteFromCloudinary(guard.driverLicenseDocumentPublicId);
    }

    const updateFields = {
      firstName: firstName || guard.firstName,
      lastName: lastName || guard.lastName,
      dateOfBirth: dateOfBirth || guard.dateOfBirth,
      email: email || guard.email,
      phone: phone || guard.phone,
      address: address !== undefined ? address : guard.address,
      city: city !== undefined ? city : guard.city,
      state: state !== undefined ? state : guard.state,
      zipCode: zipCode !== undefined ? zipCode : guard.zipCode,
      emergencyContact: emergencyContact !== undefined ? emergencyContact : guard.emergencyContact,
      emergencyPhone: emergencyPhone !== undefined ? emergencyPhone : guard.emergencyPhone,
      armedStatus: armedStatus || guard.armedStatus,
      licenseNumber: licenseNumber || guard.licenseNumber,
      licenseExpiry: licenseExpiry || guard.licenseExpiry,
      photo: photoFile ? photoFile.path : guard.photo,
      photoPublicId: photoFile ? photoFile.filename : guard.photoPublicId,
      guardCardDocument: guardCardFile ? guardCardFile.path : guard.guardCardDocument,
      guardCardDocumentPublicId: guardCardFile ? guardCardFile.filename : guard.guardCardDocumentPublicId,
      driverLicenseDocument: driverLicenseFile ? driverLicenseFile.path : guard.driverLicenseDocument,
      driverLicenseDocumentPublicId: driverLicenseFile ? driverLicenseFile.filename : guard.driverLicenseDocumentPublicId,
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
