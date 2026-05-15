const SiteMemo = require('../models/siteMemoModel');

exports.createSiteMemo = async (req, res) => {
    try {
        const { siteId, isSigned, signature } = req.body;
        const officerId = req.info._id;

        const newSiteMemo = new SiteMemo({
            siteId,
            officerId,
            isSigned: isSigned,
            signature: signature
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

exports.getSiteMemoBySiteId = async (req, res) => {
    try {
        const { siteId } = req.params;
        const officerId = req.info._id;

        const siteMemo = await SiteMemo.findOne({ siteId, officerId });

        if (!siteMemo) {
            return res.status(404).json({
                success: false,
                message: "Site memo not found.",
                data: null
            });
        }

        res.status(200).json({
            success: true,
            message: "Site memo retrieved successfully.",
            data: siteMemo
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

exports.getBySiteId = async (req, res) => {
    try {
        const { siteId } = req.params;
        const isSigned = req.query.isSigned;
        const filter = { siteId };

        if (isSigned !== undefined) {
            filter.isSigned = isSigned === 'true';
        }

        const siteMemo = await SiteMemo.find(filter)
            .populate('siteId', 'siteName')
            .populate('officerId', 'firstName lastName')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            message: "Site memos retrieved for site successfully.",
            data: siteMemo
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