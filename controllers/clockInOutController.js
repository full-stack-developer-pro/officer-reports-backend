const response = require('../services/response');
const ClockInOut = require("../models/clockInOutModel");
const Site = require("../models/sitesModel");
const uaParser = require('ua-parser-js');
const userAgent = require('express-useragent');
const { fromZonedTime, format } = require('date-fns-tz');
const haversine = require('haversine');

function userAgentParser(userAgent) {
    const parser = new uaParser(userAgent);
    const device = parser.getDevice();
    const browser = parser.getBrowser();
    const os = parser.getOS();

    return {
        device,
        browser,
        os
    };
}

module.exports.startShift = async (req, res) => {
    const { userId, clientSiteId, clockInType, timezoneOffset, latitude, longitude } = req.body;
    try {
        const userAgentHeader = req.headers['user-agent'];
        const parsedUserAgent = userAgentParser(userAgentHeader);

        let deviceType = parsedUserAgent.device?.type || 'unknown';

        if (deviceType === 'unknown') {
            const fallbackParser = userAgent.parse(userAgentHeader);
            deviceType = fallbackParser.isMobile ? 'mobile' : fallbackParser.isTablet ? 'tablet' : 'desktop';
        }
        const now = new Date();
        const localTime = fromZonedTime(now, timezoneOffset);
        const formattedLocalTime = format(localTime, 'yyyy-MM-dd HH:mm:ss', { timeZone: timezoneOffset });

        const siteData = await Site.findById(clientSiteId);
        if (!siteData) {
            return res.status(404).json({
                success: false,
                message: "Site not found."
            });
        }

        const siteLatitude = siteData.geofenceCenter.latitude;
        const siteLongitude = siteData.geofenceCenter.longitude;
        const geofenceRadius = siteData.geofenceRadius;

        const start = { latitude: parseFloat(latitude), longitude: parseFloat(longitude) };
        const end = { latitude: siteLatitude, longitude: siteLongitude };
        const distance = haversine(start, end, { unit: 'meter' });

        if (distance > geofenceRadius) {
            return res.status(200).json({
                success: true,
                message: "You are not at the site location.",
                distance,
                data: null
            });
        }

        const newClockIn = new ClockInOut({
            userId,
            clientSiteId,
            inDate: now.toISOString(),
            inDateLocal: formattedLocalTime,
            isComplete: false,
            minutesBetween: 0,
            clockInType,
            deviceType: deviceType,
            latitude,
            longitude
        });

        await newClockIn.save();
        res.status(201).json({ message: "Shift started.", newClockIn });
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Internal Server Error.", error });
    }
};

module.exports.endShift = async (req, res) => {
    const { userId, clockOutType, timezoneOffset } = req.body;

    try {
        const currentShift = await ClockInOut.findOne({
            userId,
            isComplete: false
        });

        if (!currentShift) {
            return res.status(400).json({ message: "No active shift found" });
        }

        const outDate = new Date();
        currentShift.outDate = outDate.toISOString();
        const localTime = fromZonedTime(outDate, timezoneOffset);
        currentShift.outDateLocal = format(localTime, 'yyyy-MM-dd HH:mm:ss', { timeZone: timezoneOffset });
        //currentShift.outDateLocal = outDate.toLocaleString();
        currentShift.isComplete = true;
        currentShift.clockOutType = clockOutType;

        const inDate = new Date(currentShift.inDate);
        const minutesBetween = Math.floor((outDate - inDate) / 60000);
        const hoursBetween = (minutesBetween / 60).toFixed(2);

        currentShift.minutesBetween = minutesBetween;
        currentShift.hoursBetween = parseFloat(hoursBetween);

        await currentShift.save();
        res.status(200).json({ message: "Shift ended successfully", currentShift });
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Internal Server Error.", error });
    }
};

module.exports.getClockInOut = async (req, res) => {
    try {
        const { clientSiteId } = req.params;

        const getData = await ClockInOut.find({ clientSiteId: clientSiteId });

        if (!getData || getData.length === 0) {
            response.success = true;
            response.message = "Data Not Found.";
            response.data = null;
            return res.status(200).json(response);
        } else {
            response.success = true;
            response.message = "Data retrieved Successfully.";
            response.data = getData;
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

module.exports.getAll = async (req, res) => {
    try {
        const getData = await ClockInOut.find()
            .populate({
                path: "clientSiteId",
                select: "siteName",
            })
            .populate({
                path: "userId",
                select: "firstName lastName userName employeeNumber clientId",
                populate: { path: "clientId", select: "companyName" },
            });

        const validData = getData.filter(record => record.userId);

        if (!validData || validData.length === 0) {
            return res.status(200).json({
                success: true,
                msg: "No valid Clock In Out Data Found",
                data: null
            });
        }

        const groupedData = validData.reduce((acc, record) => {
            const userId = record.userId._id;
            if (!acc[userId]) {
                acc[userId] = {
                    userId: record.userId,
                    records: [],
                    totalMinutes: 0
                };
            }
            acc[userId].records.push(record);
            acc[userId].totalMinutes += record.minutesBetween || 0;
            return acc;
        }, {});

        const result = Object.values(groupedData).map(userData => {
            const totalHours = Math.floor(userData.totalMinutes / 60);
            const remainingMinutes = userData.totalMinutes % 60;
            return {
                userId: userData.userId,
                records: userData.records,
                totalMinutes: userData.totalMinutes,
                totalHours,
                remainingMinutes
            };
        });

        return res.status(200).json({
            success: true,
            msg: "Data retrieved successfully",
            data: result
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            msg: "Internal Server Error",
            data: null
        });
    }
};




