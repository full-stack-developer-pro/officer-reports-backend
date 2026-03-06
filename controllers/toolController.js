const Tool = require("../models/toolModel");

const DEFAULT_DURATIONS = ["Monthly", "Yearly", "Quaterly"];

module.exports.addTool = async (req, res) => {
    try {
        const { toolName, planDuration, startDate, expiryDate, cost, name, email, phoneNo, toolEmailId, password, accountNumber, paymentMode } = req.body;

        planDuration.filter(val => !DEFAULT_DURATIONS.includes(val));

        const toolData = await Tool.create({
            toolName, planDuration, startDate, expiryDate, cost, name, email, phoneNo, toolEmailId, password, accountNumber, paymentMode
        });

        const savedData = await toolData.save();

        return res.status(201).json({ success: true, message: "Tool Added Successfully.", data: savedData });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}

module.exports.updateTool = async (req, res) => {
    try {
        const { id } = req.params;
        const { toolName, planDuration, startDate, expiryDate, cost, name, email, phoneNo, toolEmailId, password, accountNumber, paymentMode } = req.body;

        planDuration.filter((val) => !DEFAULT_DURATIONS.includes(val));

        const updateData = await Tool.findByIdAndUpdate(id, {
            toolName, planDuration, startDate, expiryDate, cost, name, email, phoneNo, toolEmailId, password, accountNumber, paymentMode
        }, { new: true });

        return res.status(200).json({ success: true, message: "Tool Updated Successfully.", data: updateData });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}

module.exports.getTool = async (req, res) => {
    try {
        const { id } = req.params;

        const getData = await Tool.findById(id);

        if (!getData || getData.length === 0) {
            return res.status(404).json({ success: false, message: "Tool Not Found.", data: null });
        }

        return res.status(200).json({ success: false, message: "Tool Get Successfully.", data: getData });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}

module.exports.getTools = async (req, res) => {
    try {
        const getData = await Tool.find();

        return res.status(200).json({ success: false, message: "Tools Get Successfully.", data: getData });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}

module.exports.deleteTool = async (req, res) => {
    try {
        const { id } = req.params;

        const deleteData = await Tool.findByIdAndDelete(id);

        if (!deleteData || deleteData.length === 0) {
            return res.status(404).json({ success: false, message: "Tool Not Found.", data: null });
        }

        return res.status(200).json({ success: false, message: "Tool Deleted Successfully.", data: deleteData });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}

module.exports.addDuration = async (req, res) => {
    try {
        const { id } = req.params;
        let { planDuration } = req.body;

        if (typeof planDuration === "string") {
            planDuration = [planDuration];
        }

         const updatedTool = await Tool.findByIdAndUpdate(
      id,
      { $addToSet: { planDuration: { $each: planDuration } } },
      { new: true }
    );

        const savedData = await updatedTool.save();

        return res.status(200).json({ success: true, message: "Duration Added Successfully.", data: savedData });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}