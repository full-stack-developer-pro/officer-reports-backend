const Sites = require('../models/sitesModel');
const response = require("../services/response");

module.exports.postOrder = async (req, res) => {
    try {
    const { siteId } = req.params;

    const { 
        address1, address2, city, state, postalCode, clientContact, clientPhone, maintenance, 
        maintenancePhone, phoneNo, policeContact, policePhone, postOrderComments, towingContact, towingPhone } = req.body;

        const updatedSite = await Sites.findByIdAndUpdate(siteId, { 
            address1, address2, city, state, postalCode, clientContact, clientPhone, maintenance, 
            maintenancePhone, phoneNo, policeContact, policePhone, postOrderComments, towingContact, towingPhone} , { new: true });

        if (!updatedSite) {
            return res.status(404).json({
                success: false,
                message: 'Site not found.',
                data: null
            });
        }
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