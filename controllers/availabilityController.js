const Availability = require('../models/availabilityScheduleModel');

exports.createAvailabilitySchedule = async (req, res) => {
    try {
        const { officeId, type, officerName, email, phone, city, days, schedules } = req.body;

        if (officeId) {
            const existingSchedule = await Availability.findOne({
                officeId: officeId,
            });

            if (existingSchedule) {
                return res.status(400).json({
                    message: "Availability schedule already exists for this officer",
                });
            }
        }

        const newSchedule = new Availability({
            officeId,
            type,
            officerName,
            email,
            phone,
            city,
            days,
            schedules
        });

        const savedSchedule = await newSchedule.save();
        res.status(201).json({ message: 'Availability schedule created successfully', schedule: savedSchedule });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.getAllAvailabilitySchedules = async (req, res) => {
    try {
        const schedules = await Availability.find();
        res.status(200).json({ message: 'Availability schedules fetched successfully', schedules });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.getAvailability = async (req, res) => {
    try {
        const { id } = req.params;
        const schedule = await Availability.findById(id);
        if (!schedule) {
            return res.status(404).json({ message: 'Availability schedule not found' });
        }
        res.status(200).json({ message: 'Availability schedule fetched successfully', schedule });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.updateAvailabilitySchedule = async (req, res) => {
    try {
        const { id } = req.params;
        const { officeId, type, officerName, email, phone, city, days, schedules } = req.body;

        const existingSchedule = await Availability.findOne({
            officeId: officeId,
            _id: { $ne: id }
        });

        if (existingSchedule) {
            return res.status(400).json({
                message: "Another availability schedule already exists for this officer",
            });
        }

        const updatedSchedule = await Availability.findByIdAndUpdate(id, {
            officeId,
            type,
            officerName,
            email,
            phone,
            city,
            days,
            schedules
        }, { new: true });

        if (!updatedSchedule) {
            return res.status(404).json({ message: 'Availability schedule not found' });
        }

        res.status(200).json({ message: 'Availability schedule updated successfully', schedule: updatedSchedule });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.deleteAvailabilitySchedule = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedSchedule = await Availability.findByIdAndDelete(id);
        if (!deletedSchedule) {
            return res.status(404).json({ message: 'Availability schedule not found' });
        }
        res.status(200).json({ message: 'Availability schedule deleted successfully', schedule: deletedSchedule });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.getAvailabilityByOfficeId = async (req, res) => {
    try {
        const { officeId } = req.params;
        const schedules = await Availability.find({ officeId });
        res.status(200).json({ message: 'Availability schedules fetched successfully', schedules });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};
