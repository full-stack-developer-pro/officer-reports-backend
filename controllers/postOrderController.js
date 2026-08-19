const Sites = require('../models/sitesModel');
const response = require("../services/response");
const { sendPostOrderUpdatedEmail } = require("../services/emailService");

module.exports.postOrder = async (req, res) => {
    try {
        const { siteId } = req.params;
        const image = req.file;

        const {
            address1, address2, city, state, postalCode, clientContact, clientPhone, maintenance,
            maintenancePhone, phoneNo, policeContact, policePhone, postOrderComments, towingContact, towingPhone
        } = req.body;

        const updatePayload = {
            address1,
            address2,
            city,
            state,
            postalCode,
            clientContact,
            clientPhone,
            maintenance,
            maintenancePhone,
            phoneNo,
            policeContact,
            policePhone,
            postOrderComments,
            towingContact,
            towingPhone,
        };

        if (image) {
            updatePayload.image = {
                path: image.path,
                url: image.path,
                filename: image.filename,
                public_id: image.public_id,
                resource_type: image.resource_type,
            };
        }

        const updatedSite = await Sites.findByIdAndUpdate(siteId, updatePayload, { new: true });

        if (!updatedSite) {
            return res.status(404).json({
                success: false,
                message: 'Site not found.',
                data: null
            });
        }

        sendPostOrderUpdatedEmail(updatedSite).catch((err) => {
            console.error("Error sending post order notifications:", err);
        });
        res.status(200).json({
            success: true,
            message: 'Data updated successfully.',
            data: updatedSite
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Internal Server Error.',
            error: err.message
        });
    }
};