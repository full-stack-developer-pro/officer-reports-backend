const SiteMemo = require('../models/siteMemoModel');

exports.createSiteMemo = async (req, res) => {
    try {
        const { siteId, isSigned } = req.body;
        const officerId = req.info._id;

        const newSiteMemo = new SiteMemo({
            siteId,
            officerId,
            memo_pdf: req.file ? req.file.path : null,
            isSigned: isSigned
        });

        const savedSiteMemo = await newSiteMemo.save();

        res.status(201).json({
            success: true,
            message: "Site memo created successfully",
            data: savedSiteMemo,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.getSiteMemos = async (req, res) => {
    try {
        const siteMemos = await SiteMemo.find()
            .populate('siteId', 'siteName')
            .populate('officerId', 'firstName lastName')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            message: "Site memos retrieved successfully.",
            data: siteMemos
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

