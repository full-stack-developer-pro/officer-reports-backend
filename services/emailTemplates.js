const DailyActivityReport = require("../models/dailyActivityReportModel");
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const TourStop = require("../models/officerTourStopModel");

async function dailyActivityTemplate(report) {
  const populated = await DailyActivityReport.findById(report._id).populate(
    "userId",
    "firstName lastName",
  );

  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");

  const observationComments =
    populated.observations && populated.observations.length > 0
      ? populated.observations
          .map((obs) => obs.comment || "")
          .filter(Boolean)
          .join(", ")
      : "No observations provided.";

  const clientEmail = client?.emailAddress || null;
  // const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], //[clientEmail, adminEmail].filter(e => !!e),
    subject: "New Daily Activity Report",
    html: `
            <h3>New Daily Activity Report Added By ${populated.userId.firstName}</h3>
            <p>Officer Name: ${populated.userId.firstName} ${populated.userId.lastName}</p>
            <p>Additional Notes: ${report.additionalNotes}</p>
            <p>Post Items Received: ${report.postItemsReceived}</p>
            <p>Post Shift: ${report.postShift}</p>
            <p>Special Instructions: ${report.specialInstructions}</p>
            <p>Observations: ${observationComments}</p>
            <p>Relieving Officer: ${report.relievingOfficerFirstName} ${report.relievingOfficerLastName}</p>
        `,
  };
}

async function incidentReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  // const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Incident Report",
    html: `
        <h3>New Incident Report Added By ${officer.firstName}</h3>
        <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
        <p>Site Name: ${clientSite.siteName}</p>
    `,
  };
}

async function maintenanceReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Maintenance Report",
    html: `
                <h3>New Maintenance Report Added By ${officer.firstName}</h3>
                <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
                <p>Site Name: ${clientSite.siteName}</p>
                <p>Details: ${report.details}</p>
                <p>Notification: ${report.notification}</p>
            `,
  };
}

async function parkingViolationReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  // const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Parking Violation Report",
    html: `
            <h3>New Parking Violation Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>Violator Name: ${report.violatorFirstName} ${report.violatorLastName}</p>
            <p>Detail: ${report.detail}</p>
            <p>Location: ${report.location}</p>
            <p>LP Number: ${report.licensePlateNumber}</p>
        `,
  };
}

async function passOnLogReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Pass On Log Entry Report.",
    html: `
            <h3>New Pass On Log Entry Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>PostShift: ${report.postShift}</p>
            <p>Notes: ${report.note}</p>
        `,
  };
}

async function temperatureLogReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Temperature Log Entry Report.",
    html: `
            <h3>New Temperature Entry Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>Temperature: ${report.temperature}</p>
        `,
  };
}

async function tourStopCheckInOutReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const tourStopId = await TourStop.findById(report.tourStopId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Tour Stop Entry Report.",
    html: `
            <h3>New Tour Stop Check In Out Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>Tour Stop Name: ${tourStopId.tourStopName}</p>
        `,
  };
}

async function truckCheckInOutReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Truck Check In Report.",
    html: `
            <h3>New Truck Check In Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>LP Number: ${report.LPNumber}</p>
            <p>Company: ${report.company}</p>
            <p>Driver: ${report.inDriver}</p>
            <p>Tractor Number: ${report.tractorNumber}</p>
        `,
  };
}

async function visitorLogTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Visitor Check In Report.",
    html: `
            <h3>New Visitor Check In Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>Visitor Name: ${report.visitorName}</p>
            <p>Destination: ${report.destination}</p>
            <p>Company: ${report.company}</p>
            <p>Entry Notes: ${report.inNotes}</p>
        `,
  };
}

module.exports = {
  dailyActivityTemplate,
  incidentReportTemplate,
  maintenanceReportTemplate,
  parkingViolationReportTemplate,
  passOnLogReportTemplate,
  temperatureLogReportTemplate,
  tourStopCheckInOutReportTemplate,
  truckCheckInOutReportTemplate,
  visitorLogTemplate,
};
