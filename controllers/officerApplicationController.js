const OfficerApplication = require("../models/officerApplicationModel");
const { deleteCloudinaryFiles } = require("../services/multerService");

const getCloudinaryResourceType = (fileUrl) => {
    if (fileUrl && fileUrl.includes("/raw/upload/")) return "raw";
    if (fileUrl && fileUrl.includes("/video/upload/")) return "video";
    return "image";
};

const parseSchedules = (schedules) => {
    if (schedules === undefined || schedules === "") {
        return undefined;
    }
    if (schedules === null) {
        return schedules;
    }

    let parsedSchedules = schedules;
    if (typeof parsedSchedules === "string") {
        try {
            parsedSchedules = JSON.parse(parsedSchedules);
        } catch {
            const error = new Error("schedules must be valid JSON.");
            error.status = 400;
            throw error;
        }
    }

    if (
        typeof parsedSchedules !== "object" ||
        Array.isArray(parsedSchedules) ||
        parsedSchedules === null
    ) {
        const error = new Error("schedules must be an object of start/end times.");
        error.status = 400;
        throw error;
    }

    const normalizedSchedules = {};
    for (const [day, schedule] of Object.entries(parsedSchedules)) {
        if (!schedule || typeof schedule !== "object" || Array.isArray(schedule)) {
            const error = new Error("schedules must be an object of start/end times.");
            error.status = 400;
            throw error;
        }

        normalizedSchedules[day] = { ...schedule };
        for (const key of ["start", "end"]) {
            const value = schedule[key];
            if (value !== undefined && value !== null) {
                if (typeof value !== "string" && typeof value !== "number") {
                    const error = new Error("Schedule start/end values must be strings or numbers.");
                    error.status = 400;
                    throw error;
                }
                normalizedSchedules[day][key] = String(value);
            }
        }
    }

    return normalizedSchedules;
};

module.exports.addOfficerApplication = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            city,
            officerType,
            schedules
        } = req.body || {};

        const files = req.files || [];
        const resumeFile = files.find(file => file.fieldname === "resume");
        const guardCardFile = files.find(file => file.fieldname === "guardCard");

        const addData = new OfficerApplication({
            name,
            email,
            phone,
            city,
            officerType,
            schedules: parseSchedules(schedules),
            resume: resumeFile ? resumeFile.path : null,
            resumePublicId: resumeFile ? resumeFile.filename : null,
            guardCard: guardCardFile ? guardCardFile.path : null,
            guardCardPublicId: guardCardFile ? guardCardFile.filename : null,
        });

        const savedData = await addData.save();

        return res.status(201).json({
            success: true,
            message: "Officer application submitted successfully.",
            data: savedData,
        });
    } catch (error) {
        if (!error.status) {
            console.error("Error adding officer application:", error);
        }
        return res.status(error.status || 500).json({
            success: false,
            message: error.status ? error.message : "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.getAllOfficerApplications = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const { search } = req.query;

        let filter = {};

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
                { city: { $regex: search, $options: "i" } }
            ];
        }

        const total = await OfficerApplication.countDocuments(filter);

        const applications = await OfficerApplication.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            message: "Officer applications retrieved successfully.",
            data: applications,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            },
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.getOfficerApplication = async (req, res) => {
    try {
        const { id } = req.params;

        const application = await OfficerApplication.findById(id);

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Application retrieved successfully.",
            data: application,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.updateOfficerApplicationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, city, officerType, schedules } = req.body || {};
        const files = req.files || [];
        const resumeFile = files.find(file => file.fieldname === "resume");
        const guardCardFile = files.find(file => file.fieldname === "guardCard");

        const updatedData = await OfficerApplication.findByIdAndUpdate(
            id,
            {
                name,
                email,
                phone,
                city,
                officerType,
                schedules: parseSchedules(schedules),
                ...(resumeFile && {
                    resume: resumeFile.path,
                    resumePublicId: resumeFile.filename,
                }),
                ...(guardCardFile && {
                    guardCard: guardCardFile.path,
                    guardCardPublicId: guardCardFile.filename,
                }),
            },
            { new: true }
        );

        if (!updatedData) {
            return res.status(404).json({
                success: false,
                message: "Application not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Application status updated successfully.",
            data: updatedData,
        });

    } catch (error) {
        if (!error.status) {
            console.error("Error updating officer application:", error);
        }
        return res.status(error.status || 500).json({
            success: false,
            message: error.status ? error.message : "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.deleteOfficerApplication = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedData = await OfficerApplication.findByIdAndDelete(id);

        if (!deletedData) {
            return res.status(404).json({
                success: false,
                message: "Application not found.",
                data: null,
            });
        }

        await deleteCloudinaryFiles([
            deletedData.resumePublicId && {
                public_id: deletedData.resumePublicId,
                resource_type: getCloudinaryResourceType(deletedData.resume),
            },
            deletedData.guardCardPublicId && {
                public_id: deletedData.guardCardPublicId,
                resource_type: getCloudinaryResourceType(deletedData.guardCard),
            },
        ].filter(Boolean));

        return res.status(200).json({
            success: true,
            message: "Application deleted successfully.",
            data: deletedData,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};