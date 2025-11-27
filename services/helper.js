function formatHoursAndMinutes(start, end) {
    const diffMs = end - start;
    const totalMinutes = Math.floor(diffMs / 60000);

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    let result = "";

    if (hours > 0) result += `${hours} hour${hours > 1 ? "s" : ""}`;
    if (minutes > 0) result += `${hours > 0 ? " " : ""}${minutes} minute${minutes > 1 ? "s" : ""}`;

    return result || "0 minutes";
}

function formatHoursAndMinutesByMinutes(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    let result = "";

    if (hours > 0) result += `${hours} hour${hours > 1 ? "s" : ""}`;
    if (minutes > 0) result += `${hours > 0 ? " " : ""}${minutes} minute${minutes > 1 ? "s" : ""}`;

    return result || "0 minutes";
}

module.exports = {
    formatHoursAndMinutes,
    formatHoursAndMinutesByMinutes
};