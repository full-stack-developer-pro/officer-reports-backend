const PhotoStamps = require('../models/photostampsModel');
const { deleteCloudinaryFiles } = require('../services/multerService');

const parseAttachments = (attachmentsPayload) => {
    if (!attachmentsPayload) return [];

    if (typeof attachmentsPayload === 'string') {
        try {
            const parsed = JSON.parse(attachmentsPayload);
            return Array.isArray(parsed) ? parsed : [parsed];
        } catch {
            return [attachmentsPayload];
        }
    }

    return Array.isArray(attachmentsPayload) ? attachmentsPayload : [attachmentsPayload];
};

module.exports.createPhotoStamp = async (req, res) => {
    try {
        const { date, siteId } = req.body;

        const bodyAttachments = parseAttachments(req.body.attachments);
        const fileAttachments = req.files
            ? req.files.map((file) => ({
                  url: file.path,
                  public_id: file.filename,
                  resource_type: file.resource_type || 'auto',
              }))
            : [];

        const attachments = [...bodyAttachments, ...fileAttachments];

        if (!attachments.length) {
            const newPhotoStamp = new PhotoStamps({ date, siteId, attachments });
            await newPhotoStamp.save();

            return res.status(201).json({
                success: true,
                message: 'Photo stamp created successfully',
                data: newPhotoStamp,
            });
        }

        const photoStampDocs = attachments.map((attachment) => ({
            date,
            siteId,
            attachments: [attachment],
        }));

        const createdPhotoStamps = await PhotoStamps.insertMany(photoStampDocs);

        res.status(201).json({
            success: true,
            message: 'Photo stamp(s) created successfully',
            data: createdPhotoStamps,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message,
            data: null,
        });
    }
};

module.exports.getPhotoStampsBySiteId = async (req, res) => {
    try {
        const { siteId, date } = req.query;

        if (!siteId) {
            return res.status(400).json({
                success: false,
                message: 'siteId query parameter is required',
                data: null,
            });
        }

        const filter = { siteId };

        if (date) {
            const parsedDate = new Date(date);
            if (Number.isNaN(parsedDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid date query parameter',
                    data: null,
                });
            }

            const startOfDay = new Date(parsedDate);
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date(parsedDate);
            endOfDay.setHours(23, 59, 59, 999);

            filter.date = { $gte: startOfDay, $lte: endOfDay };
        }

        const photoStamps = await PhotoStamps.find(filter).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            message: 'Photo stamps retrieved successfully',
            data: photoStamps,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message,
            data: null,
        });
    }
};

module.exports.getPhotoStampById = async (req, res) => {
    try {
        const { id } = req.params;
        const photoStamp = await PhotoStamps.findById(id);

        if (!photoStamp) {
            return res.status(404).json({
                success: false,
                message: 'Photo stamp not found',
                data: null,
            });
        }

        res.status(200).json({
            success: true,
            message: 'Photo stamp retrieved successfully',
            data: photoStamp,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message,
            data: null,
        });
    }
};

module.exports.deletePhotoStamp = async (req, res) => {
    try {
        const { id } = req.params;
        const photoStamp = await PhotoStamps.findById(id);

        if (!photoStamp) {
            return res.status(404).json({
                success: false,
                message: 'Photo stamp not found',
                data: null,
            });
        }

        await deleteCloudinaryFiles(photoStamp.attachments || []);
        const deleted = await PhotoStamps.findByIdAndDelete(id);

        res.status(200).json({
            success: true,
            message: 'Photo stamp deleted successfully',
            data: deleted,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message,
            data: null,
        });
    }
};