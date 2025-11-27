const ActiveSession = require('../models/visitorModel');

function formatHoursAndMinutes(start, end) {
    const diffMs = end - start;
    const totalMinutes = Math.floor(diffMs / 60000);

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    let result = "";

    if (hours > 0) result += `${hours} hr${hours > 1 ? "s" : ""}`;
    if (minutes > 0) result += `${hours > 0 ? " " : ""}${minutes} min${minutes > 1 ? "s" : ""}`;

    return result || "0 min";
}

function formatHoursAndMinutesByMinutes(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    let result = "";

    if (hours > 0) result += `${hours} hr${hours > 1 ? "s" : ""}`;
    if (minutes > 0) result += `${hours > 0 ? " " : ""}${minutes} min${minutes > 1 ? "s" : ""}`;

    return result || "0 min";
}

// const generateSessionToken = () => {
//   return require('crypto').randomBytes(32).toString('hex');
// };

// const generateDeviceId = (req) => {
//   return req.headers['user-agent'] + '-' + Date.now();
// };

const getActiveShift = async (userId) => {
  return await ActiveSession.findOne({ 
    userId, 
    isActive: true 
  }).populate('clockInOutId');
};

module.exports = {
    formatHoursAndMinutes,
    formatHoursAndMinutesByMinutes,
    // generateSessionToken,
    // generateDeviceId,
    getActiveShift
};