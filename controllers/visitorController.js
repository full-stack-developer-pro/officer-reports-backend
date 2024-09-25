const Visitor = require("../models/visitorModel");
const response = require("../services/response");

module.exports.visitorLogCreate = async (req, res) => {
    try {
        const { LPNumber, badgeNumber, company, visitorName, userId, clientSiteId, visitorIdTypeId, destination, faceCovering,
            inNotes, visitorIdOther } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const reportData = new Visitor({
            LPNumber, 
            badgeNumber, 
            visitorName, 
            userId, 
            clientSiteId, 
            visitorIdTypeId, 
            destination, 
            faceCovering,
            inNotes, 
            visitorIdOther,
            company,
            attachments: attachmentsPaths,
            inDate: new Date
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "visitor log added successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.visitorCheckOut = async (req, res) => {
    try {
        const { id } = req.params;  
        const { outNotes } = req.body;

        const originalCheckIn = await Visitor.findById(id);
        if (!originalCheckIn) {
            return res.status(404).json({ success: false, message: "data not found", data: null });
        }

        const newCheckIn = new Visitor({
            LPNumber: originalCheckIn.LPNumber,
            afterTypeChange: originalCheckIn.afterTypeChange,
            badgeNumber: originalCheckIn.badgeNumber,
            visitorName: originalCheckIn.visitorName,
            clientSiteId: originalCheckIn.clientSiteId,
            userId: originalCheckIn.userId,
            visitorIdTypeId: originalCheckIn.visitorIdTypeId,
            destination: originalCheckIn.destination,
            inNotes: originalCheckIn.inNotes,
            visitorIdOther: originalCheckIn.visitorIdOther,
            company: originalCheckIn.company,
            
            outNotes,
            isCheckOut: true,
            outDate: new Date
        });


        const savedData = await newCheckIn.save();

        return res.status(201).json({ success: true, message: "Visitor checked Out.", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.visitorLogGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Visitor.findById(_id);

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

module.exports.getAllVisitorLogs = async (req, res) => {
    try {
        const getData = await Visitor.find();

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

module.exports.getAllVisitorLogsByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isCheckOut } = req.query;

        let filter = { userId: userId };

        if (isCheckOut !== undefined) {
            filter.isCheckOut = isCheckOut;
        }

        const getData = await Visitor.find(filter);

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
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



// module.exports.getAllVisitorLogsByUserId = async (req, res) => {
//     try {
//         const { userId } = req.params;
//         const getData = await Visitor.find({ userId: userId });

//         if (!getData || getData.length === 0) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Data Not Found.",
//                 data: null,
//             });
//         } else {
//             return res.status(200).json({
//                 success: true,
//                 message: "Data retrieved successfully.",
//                 data: getData,
//             });
//         }
//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Internal Server Error.",
//             data: null,
//         });
//     }
// };
