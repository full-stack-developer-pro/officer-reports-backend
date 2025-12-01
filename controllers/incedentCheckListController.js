const IncedentChecklist = require("../models/incidentChecklistModel");
const response = require("../services/response");
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");

module.exports.incedentChecklistAdd = async (req, res) => {
    try {
        const { clientSiteId, incidentType, step1, step2, step3, step4, step5 } = req.body;

        const userData = req.info;

        const site = await Site.findById(clientSiteId).select('siteName');

        const reportData = new IncedentChecklist({
            clientSiteId, 
            incidentType, 
            step1, 
            step2, 
            step3, 
            step4, 
            step5,
            userId: userData._id
        });

        const savedData = await reportData.save();

        // const user = await Officer.findById(userData._id).select("firstName lastName");

        // const clientSite = await Site.findById(clientSiteId);
        // if (!clientSite) {
        //     return res.status(404).json({
        //         success: false,
        //         message: "Client site not found.",
        //         data: null,
        //     });
        // }

        // const client = await Client.findById(clientSite.clientId).populate("adminId");

        // const clientEmail = client.emailAddress;
        // const adminEmail = client.adminId.emailAddress;

        // const mailOptions = {
        //     from: process.env.EMAIL_USER,
        //     to: [clientEmail, adminEmail],
        //     subject: "New Incedent Check List Report",
        //     html: `
        //         <h3>New Incedent Check List Report Added By ${user.firstName}</h3>
        //         <p>Officer Name: ${user.firstName} ${user.lastName}</p>
        //         <p>Site Name: ${site.siteName}</p>
        //         <p>Incident Type: ${incidentType}</p>
        //     `
        // };
        // try {
        //     await transporter.sendMail(mailOptions);
        // } catch (emailError) {
        // }

        return res.status(201).json({ success: true, message: "Incedent Checklist Add Successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.incedentChecklistUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { clientSiteId, incidentType, step1, step2, step3, step4, step5 } = req.body;

        const updatedData = await IncedentChecklist.findByIdAndUpdate(
            id,
            {clientSiteId, incidentType, step1, step2, step3, step4, step5 },
            { new: true, runValidators: true }
        );

        if (!updatedData) {
            return res.status(404).json({
                success: false,
                message: "Data not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Data updated successfully.",
            data: updatedData,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.incedentChecklistGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await IncedentChecklist.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllIncedentChecklist = async (req, res) => {
    try {
        const getData = await IncedentChecklist.find();

        if (!getData || getData.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Data retrieved successfully.",
                data: getData,
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.incedentDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await IncedentChecklist.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Deleted Successfully.";
            response.data = Data;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.incedentChecklistGetBySiteId = async (req, res) => {
    try {
        const { clientSiteId } = req.params;

        const getData = await IncedentChecklist.find({clientSiteId: clientSiteId});

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}