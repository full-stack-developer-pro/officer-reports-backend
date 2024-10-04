const response = require('../services/response');
const ClockInOut = require("../models/clockInOutModel");

module.exports.startShift = async (req, res) => {
    const { userId, clientSiteId } = req.body;

    try {
        const newClockIn = new ClockInOut({
            userId,
            clientSiteId,
            inDate: new Date().toISOString(),
            inDateLocal: new Date().toLocaleString(),
            isComplete: false,
            minutesBetween: 0, 
        });

        await newClockIn.save();
        res.status(201).json({ message: "Shift started.", newClockIn });
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error.", error });
    }
};

module.exports.endShift = async (req, res) => {
    const { userId } = req.body;

    try {
        const currentShift = await ClockInOut.findOne({
            userId,
            isComplete: false,
        });

        if (!currentShift) {
            return res.status(400).json({ message: "No active shift found" });
        }

        currentShift.outDate = new Date().toISOString();
        currentShift.outDateLocal = new Date().toLocaleString();
        currentShift.isComplete = true;

        const minutesBetween = Math.floor(
            (new Date(currentShift.outDate) - new Date(currentShift.inDate)) / 60000
        );
        currentShift.minutesBetween = minutesBetween;

        await currentShift.save();
        res.status(200).json({ message: "Shift ended successfully", currentShift });
    } catch (error) {
        res.status(500).json({ message: "Failed to end shift", error });
    }
};


module.exports.getClockInOut = async (req, res) => {
    try {
        const { clientSiteId } = req.params;

        const getData = await ClockInOut.find({clientSiteId: clientSiteId});

        if (!getData || getData.length === 0) {
            response.success = true;
            response.message = "Data Not Found.";
            response.data = null;
            response.clientSiteId = null;
            return res.status(200).json(response);
        } else {
            response.success = true;
            response.message = "Data retrieved Successfully.";
            response.data = getData;
            response.clientSiteId = clientSiteId;
            return res.status(200).json(response);
        }
    } catch (error) {
        const response = {
            success: false,
            message: "Internal Server Error",
            data: null,
        };
        return res.status(500).json(response);
    }
};


// // Go to Break
// router.post("/go-to-break", async (req, res) => {
//     const { userId, clientSiteId } = req.body;

//     try {
//         // Create a new break clock-in record
//         const breakClockIn = new ClockInOut({
//             userId,
//             clientSiteId,
//             inDate: new Date().toISOString(),
//             inDateLocal: new Date().toLocaleString(),
//             isComplete: false,
//         });

//         await breakClockIn.save();
//         res.status(201).json({ message: "Break started successfully", breakClockIn });
//     } catch (error) {
//         res.status(500).json({ message: "Failed to start break", error });
//     }
// });

// // Return from Break
// router.post("/return-from-break", async (req, res) => {
//     const { userId } = req.body;

//     try {
//         // Find the ongoing break record
//         const currentBreak = await ClockInOut.findOne({
//             userId,
//             isComplete: false,
//         });

//         if (!currentBreak) {
//             return res.status(400).json({ message: "No active break found" });
//         }

//         // End the break by setting the outDate and marking as complete
//         currentBreak.outDate = new Date().toISOString();
//         currentBreak.outDateLocal = new Date().toLocaleString();
//         currentBreak.isComplete = true;

//         const minutesBetween = Math.floor(
//             (new Date(currentBreak.outDate) - new Date(currentBreak.inDate)) / 60000
//         );
//         currentBreak.minutesBetween = minutesBetween;

//         await currentBreak.save();
//         res.status(200).json({ message: "Returned from break successfully", currentBreak });
//     } catch (error) {
//         res.status(500).json({ message: "Failed to return from break", error });
//     }
// });

// // Go to Lunch
// router.post("/go-to-lunch", async (req, res) => {
//     const { userId, clientSiteId } = req.body;

//     try {
//         // Create a new lunch clock-in record
//         const lunchClockIn = new ClockInOut({
//             userId,
//             clientSiteId,
//             inDate: new Date().toISOString(),
//             inDateLocal: new Date().toLocaleString(),
//             isComplete: false,
//         });

//         await lunchClockIn.save();
//         res.status(201).json({ message: "Lunch started successfully", lunchClockIn });
//     } catch (error) {
//         res.status(500).json({ message: "Failed to start lunch", error });
//     }
// });

// // Return from Lunch
// router.post("/return-from-lunch", async (req, res) => {
//     const { userId } = req.body;

//     try {
//         // Find the ongoing lunch record
//         const currentLunch = await ClockInOut.findOne({
//             userId,
//             isComplete: false,
//         });

//         if (!currentLunch) {
//             return res.status(400).json({ message: "No active lunch found" });
//         }

//         // End the lunch by setting the outDate and marking as complete
//         currentLunch.outDate = new Date().toISOString();
//         currentLunch.outDateLocal = new Date().toLocaleString();
//         currentLunch.isComplete = true;

//         const minutesBetween = Math.floor(
//             (new Date(currentLunch.outDate) - new Date(currentLunch.inDate)) / 60000
//         );
//         currentLunch.minutesBetween = minutesBetween;

//         await currentLunch.save();
//         res.status(200).json({ message: "Returned from lunch successfully", currentLunch });
//     } catch (error) {
//         res.status(500).json({ message: "Failed to return from lunch", error });
//     }
// });

// module.exports = router;
