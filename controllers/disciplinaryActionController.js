const DosciplinaryAction = require('../models/disciplinaryActionReport');

module.exports.createDisciplinaryAction = async (req, res) => {
    try {
        const disciplinaryAction = new DosciplinaryAction(req.body);

        await disciplinaryAction.save();

        res.status(201).json({
            success: true,
            message: "Disciplinary action report created successfully",
            data: disciplinaryAction,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
            data: null,
        });
    }
};

module.exports.getAllDisciplinaryActions = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.max(1, Number.parseInt(req.query.limit, 10) || 10);
        const skip = (page - 1) * limit;

        const [disciplinaryActions, total] = await Promise.all([
            DosciplinaryAction.find()
                .populate('officerId', 'firstName lastName isActive isPermanent')
                .populate('siteId', 'siteName')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            DosciplinaryAction.countDocuments()
        ]);

        res.status(200).json({
            success: true,
            message: 'Disciplinary action reports retrieved successfully',
            data: disciplinaryActions,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message, data: null });
    }
};

module.exports.getDisciplinaryActionById = async (req, res) => {
    try {
        const disciplinaryAction = await DosciplinaryAction.findById(req.params.id)
            .populate('officerId', 'firstName lastName isActive isPermanent')
            .populate('siteId', 'siteName');

        if (!disciplinaryAction) {
            return res.status(404).json({ success: false, message: 'Disciplinary action report not found', data: null });
        }

        res.status(200).json({ success: true, message: 'Disciplinary action report retrieved successfully', data: disciplinaryAction });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message, data: null });
    }
};

module.exports.updateDisciplinaryAction = async (req, res) => {
    try {
        const disciplinaryAction = await DosciplinaryAction.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        )
            .populate("officerId", "firstName lastName")
            .populate("siteId", "siteName");

        if (!disciplinaryAction) {
            return res.status(404).json({
                success: false,
                message: "Disciplinary action report not found",
                data: null,
            });
        }

        res.status(200).json({
            success: true,
            message: "Disciplinary action report updated successfully",
            data: disciplinaryAction,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
            data: null,
        });
    }
};

module.exports.deleteDisciplinaryAction = async (req, res) => {
    try {
        const disciplinaryAction = await DosciplinaryAction.findByIdAndDelete(req.params.id);

        if (!disciplinaryAction) {
            return res.status(404).json({ success: false, message: 'Disciplinary action report not found', data: null });
        }

        res.status(200).json({ success: true, message: 'Disciplinary action report deleted successfully', data: disciplinaryAction });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message, data: null });
    }
};

module.exports.getDisciplinaryActionsByOfficerId = async (req, res) => {
    try {
        const disciplinaryActions = await DosciplinaryAction.find({ officerId: req.params.officerId })
            .populate('officerId', 'firstName lastName emailAddress phoneNumber')
            .populate('siteId', 'siteName')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, message: 'Disciplinary action reports retrieved successfully', data: disciplinaryActions });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message, data: null });
    }
};