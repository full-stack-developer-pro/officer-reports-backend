const SiteVisitModel = require('../models/siteVisitModel');
const Site = require('../models/sitesModel');

module.exports.addSiteVisit = async (req, res) => {
    try {
        const { clientId, siteId, visitDay, visitDate, visitorName, feedback } = req.body;  
        const newSiteVisit = new SiteVisitModel({
            clientId,
            siteId,
            visitDay,
            visitDate,
            visitorName,
            feedback
        });
        await newSiteVisit.save();

          await Site.findByIdAndUpdate(
            siteId,
            {
                siteVisited: true,
                lastSiteVisitDate: visitDate,
            },
            { new: true }
        );

        res.status(201).json({ success: true, message: "Site visit added successfully", data: newSiteVisit });
    } catch (error) {
        console.error("Error adding site visit:", error);
        res.status(500).json({ success: false, message: "Internal server error", error: error.message });
    }
};

module.exports.getSiteVisits = async (req, res) => {
    try {
        const siteVisits = await SiteVisitModel.find().populate('clientId', 'companyName').populate('siteId', 'siteName');
        res.status(200).json({ success: true, message: "Site visits fetched successfully", data: siteVisits });
    } catch (error) {
        console.error("Error fetching site visits:", error);
        res.status(500).json({ success: false, message: "Internal server error", error: error.message });
    }
};