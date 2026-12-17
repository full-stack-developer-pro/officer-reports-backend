const Admin = require("../models/officersModel");
const bcryptService = require('../services/bcryptService');
const response = require('../services/response');
const jwtService = require('../services/jwtService');
const ClockInOut = require("../models/clockInOutModel");
const emailService = require("../services/emailService");
const mongoose = require("mongoose");
const Daily_Activity_Report = require("../models/dailyActivityReportModel");
const Field_Inspection_Report = require("../models/fieldInspectionModel");
const Incedent_Report = require("../models/incidentReportModel");
const Maintenance_Report = require("../models/maintenanceReportModel");
const Parking_Violation_Report = require("../models/parkingViolationModel");
const PassOnLog = require("../models/passOnLogWriteModel");
const Truck_Log_Report = require("../models/truckCheckInModel");
const Temperature_Report = require("../models/temperatureLogModel");
const Visitor_Report = require("../models/visitorModel");
const Tour_Stop = require("../models/officerTourStopModel");
const Clock_In_Out = require("../models/clockInOutModel");
const Vacation = require("../models/vacationRequestModel");
const Schedule = require("../models/scheduleModel");
const ActiveSession = require("../models/activeStatusModel");
const Notification = require("../models/notificationModel");
const HourlyReport = require("../models/hourlyReportModel");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require('moment-timezone');
const WorkorderContent = require("../models/workorderContentModel");
const QuoteForm = require("../models/quoteFormModel");
const PhoneCallLead = require("../models/phoneCallLeadsModel");
const EmailEnquiryLead = require("../models/emailEnquiryLeadsModel");
const OpenEmailLead = require("../models/openEmailsLeadsModel");
const SentEmailLead = require("../models/sentEmailLeadsModel");
const MasterLead = require("../models/masterLeadModel");
const UploadedLead = require("../models/uploadedLeadsModel");
const ProspectClientDoc = require("../models/prospectClientDocModel");
const Booking = require("../models/bookingModel");
const AutomatedContract = require("../models/automatedContractModel");
const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");
const Contractor = require("../models/contractModel");
const DisciplinaryAction = require("../models/disciplinaryActionReport");
const Site = require("../models/sitesModel");

module.exports.login = async (req, res) => {
  try {
    const { userName, password } = req.body;
    const userData = await Admin.findOne({
      userName,
      role: {
        $in: [
          "admin",
          "superadmin",
          "leadAdmin",
          "jobAdmin",
          "marketing",
          "salesperson",
          "operations",
          "activityadmin",
          "activitysuperadmin",
          "teammember",
          "sub-contractor",
        ],
      },
    });

    if (userData) {
      const passwordMatch = await bcryptService.comparePasswords(password, userData.password);

      if (passwordMatch) {
        const userToken = await jwtService.createJwt(userData);

        response.success = true;
        response.message = 'Welcome back, Admin! You’re successfully logged in.';
        response.data = { userData, accessToken: userToken };
        return res.status(200).send(response);
      } else {
        response.success = false;
        response.message = 'Invalid password';
        response.data = null;
        return res.status(400).send(response);
      }
    } else {
      response.success = false;
      response.message = 'provided username or password is incorrect.';
      response.data = null;
      return res.status(400).send(response);
    }
  } catch (error) {
    console.log(error);
    response.success = false;
    response.message = 'Internal Server Error';
    response.data = null;
    return res.status(500).json(response);
  }
};

module.exports.adminGetById = async (req, res) => {
  try {
    const { _id } = req.params;

    const getData = await Admin.findById(_id)

    if (!getData || getData.length === 0) {
      response.success = false;
      response.message = "Admin Not Found.";
      response.data = null;
      res.status(404).json(response);
    } else {
      response.success = true;
      response.message = "Admin Get Successfully.";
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

module.exports.getAdmins = async (req, res) => {
  try {
    const admins = await Admin.find({
      _id: { $ne: req.info._id },
      role: { $in: ["admin", "leadAdmin"] },
    })
      .select("-password -resetPasswordOTP -resetPasswordOTPExpires")
      .sort({ firstName: 1, lastName: 1 });

    return res.status(200).json({
      success: true,
      message: "Admins fetched successfully.",
      data: admins,
    });
  } catch (error) {
    console.error("Error fetching admins:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.forgotUserName = async (req, res) => {
  try {
    const { email } = req.body;

    const officer = await Admin.findOne({ emailAddress: email });

    if (!officer) {
      return res.status(404).json({ message: 'User not found with the provided email address. Please enter the email address associated with your account.' });
    }

    const subject = 'Your Username';
    const text = `Hello ${officer.firstName},\n\nYour username is: ${officer.userName}\n\nRegards,\nSupport Team`;

    await emailService.sendEmail(officer.emailAddress, subject, text);

    res.status(200).json({ message: 'Username has been sent to your email address.' });
  } catch (error) {
    res.status(500).json({ message: 'An error occurred while processing your request.' });
  }
};

module.exports.forgotPassword = async (req, res) => {
  try {
    const { userName } = req.body;
    const user = await Admin.findOne({ userName });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found', data: null });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiration = Date.now() + 15 * 60 * 1000;

    user.resetPasswordOTP = otp;
    user.resetPasswordOTPExpires = otpExpiration;

    await user.save();

    const emailText = `You are receiving this because you (or someone else) have requested the reset of the password for your account.\n\n` +
      `Your OTP code is: ${otp}. Please verify.\n\n` +
      `This OTP is valid for 15 minutes. If you did not request this, please ignore this email and your password will remain unchanged.\n`;

    await emailService.sendEmail(user.emailAddress, 'Password Reset OTP', emailText);

    res.status(200).json({ success: true, message: 'Password reset OTP sent successfully', data: null });
  } catch (error) {
    console.log(error)
    return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
  }
};

module.exports.resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match', data: null });
    }

    const user = await Admin.findOne({
      resetPasswordOTP: token,
      resetPasswordOTPExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'OTP is invalid or has expired', data: null });
    }

    const hashedPassword = await bcryptService.hashPassword(password, 10);
    user.password = hashedPassword;

    user.resetPasswordOTP = undefined;
    user.resetPasswordOTPExpires = undefined;

    await user.save();

    return res.status(200).json({ success: true, message: 'Password has been reset successfully', data: null });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
  }
};

module.exports.filterSiteActivityReports = async (req, res) => {
  try {
    const { clientId, clientSiteId, officerId, fromDate, toDate } = req.body;

    const matchFilters = {
      ...(officerId && { officerId: new mongoose.Types.ObjectId(officerId) }),
      ...(fromDate &&
        toDate && {
        createdAt: {
          $gte: new Date(new Date(fromDate).setHours(23, 59, 59, 999)),
          $lte: new Date(new Date(toDate).setHours(23, 59, 59, 999)),
        },
      }),
      ...(clientId && { "siteDetails.clientId": new mongoose.Types.ObjectId(clientId) }),
      ...(clientSiteId && { clientSiteId: new mongoose.Types.ObjectId(clientSiteId) }),
    };

    const reportModels = [
      { model: Field_Inspection_Report, activity: "Field_Inspection_Report" },
      { model: Daily_Activity_Report, activity: "Daily_Activity_Report" },
      { model: Incedent_Report, activity: "Incedent_Report" },
      { model: Maintenance_Report, activity: "Maintenance_Report" },
      { model: Parking_Violation_Report, activity: "Parking_Violation_Report" },
      { model: PassOnLog, activity: "PassOnLog" },
      { model: Truck_Log_Report, activity: "Truck_Log_Report" },
      { model: Temperature_Report, activity: "Temperature_Report" },
      { model: Visitor_Report, activity: "Visitor_Report" },
      { model: Tour_Stop, activity: "Tour_Stop" },
      { model: Clock_In_Out, activity: "Clock_In_Out" },
    ];

    const promises = reportModels.map(({ model, activity }) =>
      model.aggregate([
        {
          $lookup: {
            from: "sites",
            localField: "clientSiteId",
            foreignField: "_id",
            as: "siteDetails",
          },
        },
        { $unwind: { path: "$siteDetails", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "clients",
            localField: "siteDetails.clientId",
            foreignField: "_id",
            as: "clientDetails",
          },
        },
        { $unwind: { path: "$clientDetails", preserveNullAndEmptyArrays: true } },
        {
          $match: matchFilters,
        },
        {
          $group: {
            _id: {
              client: "$clientDetails.companyName",
              site: "$siteDetails.siteName",
            },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            client: "$_id.client",
            site: "$_id.site",
            activity: activity,
            count: 1,
          },
        },
      ])
    );

    const results = await Promise.all(promises);

    const groupedResults = results.flat().reduce((acc, report) => {
      const key = `${report.client}-${report.site}`;
      if (!acc[key]) {
        acc[key] = {
          client: report.client,
          site: report.site,
          activities: [],
        };
      }
      acc[key].activities.push({
        activity: report.activity,
        count: report.count || 0,
      });
      return acc;
    }, {});

    const allActivities = reportModels.map(({ activity }) => activity);
    const formattedResults = Object.values(groupedResults).map((group) => {
      const activityCounts = allActivities.map((activity) => {
        const existing = group.activities.find((a) => a.activity === activity);
        return {
          activity,
          count: existing ? existing.count : 0,
        };
      });
      const totalCount = activityCounts.reduce((sum, { count }) => sum + count, 0);

      return {
        client: group.client,
        site: group.site,
        activities: activityCounts,
        totalCount
      };
    });

    res.status(200).json({
      success: true,
      data: formattedResults,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null
    });
  }
};

module.exports.adminCompanyInfoAdd = async (req, res) => {
  try {
    const { _id } = req.params;
    const { companyName, address1, address2, city, state, postalCode, country, firstDayOfWeek } = req.body;
    const companyLogo = req.file;

    const existingData = await Admin.findById(_id);
    if (!existingData) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        data: null
      });
    }

    existingData.companyName = companyName;
    existingData.address1 = address1;
    existingData.address2 = address2;
    existingData.city = city;
    existingData.state = state;
    existingData.postalCode = postalCode;
    existingData.country = country;
    existingData.firstDayOfWeek = firstDayOfWeek;

    if (companyLogo) {
      existingData.companyLogo = {
        _id: new mongoose.Types.ObjectId(),
        path: companyLogo.path,
        url: `/uploads/${companyLogo.filename}`,
        uploadedDate: new Date().toISOString(),
      };
    }

    await existingData.save();

    response.success = true;
    response.message = 'User company information updated successfully.';
    response.data = existingData;
    res.status(200).json(response);
  } catch (error) {
    response.success = false;
    response.message = 'Internal Server Error';
    response.data = null;
    res.status(500).json(response);
  }
};

module.exports.removeCompanyLogo = async (req, res) => {
  try {
    const { adminId, logoId } = req.params;

    const existingData = await Admin.findById(adminId);
    if (!existingData) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        data: null
      });
    }

    if (existingData.companyLogo && existingData.companyLogo._id.toString() === logoId) {
      existingData.companyLogo = null;
      await existingData.save();

      return res.status(200).json({
        success: true,
        message: 'logo removed successfully.',
        data: existingData
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'No matching company logo to remove',
        data: null
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal Server Error',
      data: null
    });
  }
};

module.exports.downloadSiteActivityReport = async (req, res) => {
  try {
    const reportModels = [
      { model: Field_Inspection_Report, activity: "Field_Inspection_Report" },
      { model: Daily_Activity_Report, activity: "Daily_Activity_Report" },
      { model: Incedent_Report, activity: "Incident_Report" },
      { model: Maintenance_Report, activity: "Maintenance_Request" },
      { model: Parking_Violation_Report, activity: "Parking_Violation" },
      { model: PassOnLog, activity: "Pass_On_Log" },
      { model: Truck_Log_Report, activity: "Truck_Log" },
      { model: Temperature_Report, activity: "Temperature_Log" },
      { model: Visitor_Report, activity: "Visitor_Log" },
      { model: Tour_Stop, activity: "Tour_Stop_Scan" },
      { model: Clock_In_Out, activity: "Clock_In/Clock_Out" },
    ];

    const promises = reportModels.map(({ model, activity }) =>
      model.aggregate([
        {
          $lookup: {
            from: "sites",
            localField: "clientSiteId",
            foreignField: "_id",
            as: "siteDetails",
          },
        },
        { $unwind: { path: "$siteDetails", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "clients",
            localField: "siteDetails.clientId",
            foreignField: "_id",
            as: "clientDetails",
          },
        },
        { $unwind: { path: "$clientDetails", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: {
              client: "$clientDetails.companyName",
              site: "$siteDetails.siteName",
            },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            client: "$_id.client",
            site: "$_id.site",
            activity: activity,
            count: 1,
          },
        },
      ])
    );

    const results = await Promise.all(promises);
    const flatResults = results.flat();

    const excelData = flatResults.map((result, index) => ({
      ID: index + 1,
      Client: result.client || "N/A",
      Site: result.site || "N/A",
      Activity: result.activity || "N/A",
      Count: result.count || 0,
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    XLSX.utils.book_append_sheet(workbook, worksheet, "Site Activity Report");

    const filePath = path.join(__dirname, "../uploads", `Site_Activity_Report_${Date.now()}.xlsx`);

    XLSX.writeFile(workbook, filePath, { bookType: "xlsx", type: "buffer" });

    res.download(filePath, "Site_Activity_Report.xlsx", (err) => {
      if (err) {
        res.status(500).send("Error downloading the file.");
      } else {
        fs.unlinkSync(filePath);
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports.getStatistics = async (req, res) => {
  try {
    const timezone = 'America/Los_Angeles';
    const todayStart = moment.tz(timezone).startOf("day").utc().toDate();
    const todayEnd = moment.tz(timezone).endOf("day").utc().toDate();
    const threeDaysFromToday = moment.tz(timezone).startOf("day").add(3, "days").utc().toDate();

    const nowPT = moment().tz(timezone);

    const now = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss")).toDate();

    const clientStartDateReminderList = await Site.find({
      startDateTime: {
        $gte: todayStart,
        $lt: threeDaysFromToday
      }
    })
      .select("clientId siteName address1 city state postalCode startDateTime")
      .populate("clientId", "clientName companyName")
      .sort({ startDateTime: 1 });

    const formattedClientStartDateReminderList = clientStartDateReminderList.map((site) => ({
      siteId: site._id,
      siteName: site.siteName,
      address1: site.address1,
      city: site.city,
      state: site.state,
      postalCode: site.postalCode,
      startDateTime: site.startDateTime,
      clientName:
        site.clientId?.clientName ||
        site.clientId?.companyName ||
        site.siteName ||
        ""
    }));

    const dutyList = await ActiveSession.aggregate([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "officer"
        }
      },
      { $unwind: "$officer" },
      {
        $lookup: {
          from: "sites",
          localField: "clientSiteId",
          foreignField: "_id",
          as: "site"
        }
      },
      { $unwind: "$site" },
      {
        $lookup: {
          from: "clockinouts",
          let: { firstClockId: { $arrayElemAt: ["$clockIds", 0] } },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$firstClockId"] }
              }
            }
          ],
          as: "clock"
        }
      },
      {
        $unwind: {
          path: "$clock",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "clockinouts",
          localField: "clockInOutId",
          foreignField: "_id",
          as: "session"
        }
      },

      {
        $unwind: {
          path: "$session",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "schedules",
          let: {
            officerId: "$userId",
            siteId: "$clientSiteId",
            clockInTime: "$clock.inDate"
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$officerId", "$$officerId"] },
                    { $eq: ["$siteId", "$$siteId"] }
                  ]
                }
              }
            },
            { $unwind: "$dates" },
            {
              $match: {
                $expr: {
                  $and: [
                    {
                      $eq: [
                        { $year: "$dates.startDateTime" },
                        { $year: "$$clockInTime" }
                      ]
                    },
                    {
                      $eq: [
                        {
                          // $dateToString: {
                          //   format: "%Y-%m-%d",
                          //   date: "$dates.startDateTime",
                          //   timezone: "America/Los_Angeles"
                          // }
                          $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$dates.startDateTime"
                          }
                        },
                        {
                          $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$$clockInTime",
                            timezone: "America/Los_Angeles"
                          }
                        }
                      ]
                    }
                  ]
                }
              }
            },
            { $limit: 1 },
            {
              $project: {
                _id: 0,
                startDateTime: "$dates.startDateTime",
                endDateTime: "$dates.endDateTime"
              }
            }
          ],
          as: "todaySchedule"
        }
      },
      {
        $addFields: {
          todaySchedule: { $arrayElemAt: ["$todaySchedule", 0] },
          now: now
        }
      },
      {
        $project: {
          _id: 1,
          userId: 1,
          clientSiteId: 1,
          createdAt: 1,
          firstName: "$officer.firstName",
          lastName: "$officer.lastName",
          phoneNumber: "$officer.phoneNumber",
          emailAddress: "$officer.emailAddress",
          siteName: "$site.siteName",
          siteAddress: "$site.address1",
          startDateTime: "$todaySchedule.startDateTime",
          endDateTime: "$todaySchedule.endDateTime",
          //clockInOutId: "$clock._id",
          //clockInTime: "$clock.inDateLocal",
          clockInOutId: "$clockInOutId",
          clockInTime: "$session.inDateLocal",
          clockStatus: "$clock.isComplete",
          clockInType: {
            $switch: {
              branches: [
                { case: { $eq: ["$lastClockType", "start-shift"] }, then: 1 },
                { case: { $eq: ["$lastClockType", "end-lunch"] }, then: 2 },
                { case: { $eq: ["$lastClockType", "end-break"] }, then: 3 }
              ],
              default: null
            }
          },
          shiftTimeOver: {
            $cond: [
              {
                $ifNull: ["$todaySchedule.endDateTime", false]
              },
              {
                $cond: [
                  {
                    $lt: ["$todaySchedule.endDateTime", "$now"]
                  },
                  true,
                  {
                    $cond: [
                      {
                        $and: [
                          { $ne: ["$clock.inDate", null] },
                          {
                            $gt: [
                              { $subtract: ["$now", "$clock.inDate"] },
                              1000 * 60 * 60 * 12
                            ]
                          }
                        ]
                      },
                      true,
                      false
                    ]
                  }
                ]
              },
              false
            ]
          },
          status: {
            $cond: {
              if: { $eq: ["$clock.isComplete", true] },
              then: "old session",
              else: "active"
            }
          }
        }
      },

      { $sort: { createdAt: -1 } }
    ]);

    const onDutyCount = dutyList.length;

    const lateArrivalList = await ActiveSession.aggregate([
      {
        $match: {
          isActive: true
        }
      },
      {
        $lookup: {
          from: "clockinouts",
          let: {
            firstClockId: { $arrayElemAt: ["$clockIds", 0] }
          },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$firstClockId"] }
              }
            },
            {
              $project: {
                _id: 0,
                inDate: 1
              }
            }
          ],
          as: "firstClock"
        }
      },
      {
        $addFields: {
          clockInDate: { $arrayElemAt: ["$firstClock.inDate", 0] }
        }
      },
      {
        $match: {
          clockInDate: { $ne: null }
        }
      },
      {
        $addFields: {
          clockInDateLosAngeles: {
            $dateFromString: {
              dateString: {
                $dateToString: {
                  format: "%Y-%m-%dT%H:%M:%S.%L",
                  date: "$clockInDate",
                  timezone: timezone
                }
              }
            }
          }
        }
      },
      {
        $lookup: {
          from: "schedules",
          localField: "userId",
          foreignField: "officerId",
          as: "schedule"
        }
      },
      { $unwind: "$schedule" },
      { $unwind: "$schedule.dates" },
      {
        $addFields: {
          scheduleStartUTC: "$schedule.dates.startDateTime",
          lateDifference: {
            $subtract: [
              "$clockInDateLosAngeles",
              "$schedule.dates.startDateTime"
            ]
          }
        }
      },
      {
        $match: {
          $expr: {
            $and: [
              { $gte: ["$lateDifference", 10 * 60 * 1000] },
              { $lte: ["$lateDifference", 12 * 60 * 60 * 1000] }
            ]
          }
        }
      },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "officer"
        }
      },
      { $unwind: "$officer" },
      {
        $project: {
          _id: 1,
          firstName: "$officer.firstName",
          lastName: "$officer.lastName",
          phoneNumber: "$officer.phoneNumber",
          emailAddress: "$officer.emailAddress",
          inDate: "$clockInDate",
          inDateLosAngeles: "$clockInDateLosAngeles",
          scheduleStartUTC: 1,
          lateMinutes: {
            $round: [
              {
                $divide: ["$lateDifference", 1000 * 60]
              },
              0
            ]
          }
        }
      },
      {
        $sort: {
          lateMinutes: -1
        }
      }
    ]);

    const lateArrivalCount = lateArrivalList.length;

    const vacationOfficerList = await Vacation.aggregate([
      { $match: { vacationRequestStatus: "Approved" } },
      {
        $addFields: {
          startDateObj: { $dateFromString: { dateString: "$startDate", timezone } },
          endDateObj: { $dateFromString: { dateString: "$endDate", timezone } }
        }
      },
      {
        $match: {
          $expr: {
            $and: [
              { $lte: ["$startDateObj", todayEnd] },
              { $gte: ["$endDateObj", todayStart] }
            ]
          }
        }
      },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "officer"
        }
      },
      { $unwind: "$officer" },
      {
        $lookup: {
          from: "officers",
          localField: "relievingOfficerId",
          foreignField: "_id",
          as: "relievingOfficer"
        }
      },
      {
        $unwind: {
          path: "$relievingOfficer",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "officers",
          localField: "acceptedBy",
          foreignField: "_id",
          as: "acceptedByOfficer"
        }
      },
      {
        $unwind: {
          path: "$acceptedByOfficer",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 1,
          firstName: "$officer.firstName",
          lastName: "$officer.lastName",
          phoneNumber: "$officer.phoneNumber",
          emailAddress: "$officer.emailAddress",
          startDate: "$startDate",
          endDate: "$endDate",
          relievingOfficer: {
            _id: "$relievingOfficer._id",
            firstName: "$relievingOfficer.firstName",
            lastName: "$relievingOfficer.lastName",
            phoneNumber: "$relievingOfficer.phoneNumber",
            emailAddress: "$relievingOfficer.emailAddress"
          },
          acceptedBy: {
            _id: "$acceptedByOfficer._id",
            firstName: "$acceptedByOfficer.firstName",
            lastName: "$acceptedByOfficer.lastName",
            emailAddress: "$acceptedByOfficer.emailAddress",
            role: "$acceptedByOfficer.role"
          },
          acceptedByType: "$acceptedByType",
          acceptedByRole: "$acceptedByRole",
          acceptedAt: "$acceptedAt"
        }
      }
    ]);

    const vacationOfficerCount = vacationOfficerList.length;

    const pendingVacationRequestList = await Vacation.aggregate([
      { $match: { vacationRequestStatus: "Pending" } },
      {
        $sort: {
          startDate: -1,
          endDate: -1,
        },
      },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "officer"
        }
      },
      { $unwind: "$officer" },
      {
        $project: {
          _id: 1,
          firstName: "$officer.firstName",
          lastName: "$officer.lastName",
          phoneNumber: "$officer.phoneNumber",
          emailAddress: "$officer.emailAddress",
          startDate: 1,
          endDate: 1,
          reason: 1
        }
      }
    ]);

    const pendingVacationRequests = pendingVacationRequestList.length;

    const unsignedDisciplinaryActionList = await DisciplinaryAction.find({
      $or: [
        { employeeSignature: { $exists: false } },
        { employeeSignature: null },
        { employeeSignature: "" },
        { employeeSignature: { $type: "string", $regex: "^\\s*$" } },
        { "employeeSignature.name": { $exists: false } },
        { "employeeSignature.name": null },
        { "employeeSignature.name": "" },
        { "employeeSignature.name": { $regex: "^\\s*$" } },
      ],
    })
      .select("-supervisorSignature")
      .populate("officerId", "firstName lastName isActive isPermanent")
      .populate("siteId", "siteName")
      .sort({ createdAt: -1 })
      .lean();

    const formattedUnsignedDisciplinaryActionList =
      unsignedDisciplinaryActionList.map((action) => ({
        ...action,
        status: "pending",
        reportStatus: "pending",
      }));
    const unsignedDisciplinaryActionCount =
      formattedUnsignedDisciplinaryActionList.length;

    const unsignedSiteMemoList = await Schedule.aggregate([
      {
        $lookup: {
          from: "sites",
          localField: "siteId",
          foreignField: "_id",
          as: "site",
        },
      },
      { $unwind: "$site" },
      {
        $match: {
          "site.memoContent": { $exists: true, $ne: "" },
        },
      },
      {
        $lookup: {
          from: "officers",
          localField: "officerId",
          foreignField: "_id",
          as: "officer",
        },
      },
      { $unwind: "$officer" },
      {
        $lookup: {
          from: "sitememos",
          let: {
            officerId: "$officerId",
            siteId: "$siteId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$officerId", "$$officerId"] },
                    { $eq: ["$siteId", "$$siteId"] },
                  ],
                },
              },
            },
          ],
          as: "siteMemo",
        },
      },
      {
        $unwind: {
          path: "$siteMemo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          finalIsSigned: {
            $ifNull: ["$siteMemo.isSigned", false],
          },
        },
      },
      { $match: { finalIsSigned: false } },
      {
        $group: {
          _id: {
            officerId: "$officer._id",
            siteId: "$site._id",
          },
          officer: { $first: "$officer" },
          site: { $first: "$site" },
          siteMemo: { $first: "$siteMemo" },
          finalIsSigned: { $first: "$finalIsSigned" },
        },
      },
      {
        $project: {
          _id: 0,
          officerId: "$officer._id",
          officerFirstName: "$officer.firstName",
          officerLastName: "$officer.lastName",
          officerEmail: "$officer.emailAddress",
          siteId: "$site._id",
          siteName: "$site.siteName",
          signature: "$siteMemo.signature",
          isSigned: "$finalIsSigned",
          createdAt: "$siteMemo.createdAt",
        },
      },
      { $sort: { createdAt: -1, officerFirstName: 1, officerLastName: 1 } },
    ]);
    const unsignedSiteMemoCount = unsignedSiteMemoList.length;

    const [maintenanceReportList, passOnLogList] = await Promise.all([
      Maintenance_Report.find({
        createdAt: {
          $gte: todayStart,
          $lte: todayEnd,
        },
      })
        .sort({ createdAt: -1 })
        .populate({ path: "userId", select: "firstName lastName" })
        .populate({ path: "clientSiteId", select: "siteName address1" })
        .populate({ path: "maintenanceTypeId", select: "typeName" }),
      PassOnLog.find({
        createdAt: {
          $gte: todayStart,
          $lte: todayEnd,
        },
        isDeleted: { $ne: true },
      })
        .sort({ createdAt: -1 })
        .populate({ path: "userId", select: "firstName lastName" })
        .populate({ path: "clientSiteId", select: "siteName address1" })
        .populate({ path: "clientId", select: "companyName" }),
    ]);

    const maintenanceReportCounts = maintenanceReportList.length;
    const passOnLogCounts = passOnLogList.length;

    const incidentReportList = await Incedent_Report.aggregate([
      {
        $match: {
          createdAt: {
            $gte: todayStart,
            $lte: todayEnd
          }
        }
      },
      { $lookup: { from: "officers", localField: "userId", foreignField: "_id", as: "officer" } },
      { $unwind: "$officer" },
      { $lookup: { from: "sites", localField: "clientSiteId", foreignField: "_id", as: "site" } },
      { $unwind: "$site" },
      {
        $project: {
          _id: 1,
          incidentDetails: 1,
          incidentSummary: 1,
          officerActions: 1,
          createdAt: 1,
          firstName: "$officer.firstName",
          lastName: "$officer.lastName",
          siteName: "$site.siteName",
          siteAddress: "$site.address1"
        }
      }
    ]);

    const incidentReportCounts = incidentReportList.length;

    const dailyActivityReportList = await Daily_Activity_Report.aggregate([
      {
        $match: {
          createdAt: {
            $gte: todayStart,
            $lte: todayEnd,
          },
        },
      },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "officer",
        },
      },
      { $unwind: "$officer" },
      {
        $lookup: {
          from: "sites",
          localField: "clientSiteId",
          foreignField: "_id",
          as: "site",
        },
      },
      { $unwind: "$site" },
      {
        $group: {
          _id: {
            officerId: "$officer._id",
            siteId: "$site._id",
          },
          firstName: { $first: "$officer.firstName" },
          lastName: { $first: "$officer.lastName" },
          siteName: { $first: "$site.siteName" },
          siteAddress: { $first: "$site.address1" },
          reports: {
            $push: {
              _id: "$_id",
              additionalNotes: "$additionalNotes",
              specialInstructions: "$specialInstructions",
              attachments: "$attachments",
              createdAt: "$createdAt",
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          officerId: "$_id.officerId",
          siteId: "$_id.siteId",
          firstName: 1,
          lastName: 1,
          siteName: 1,
          siteAddress: 1,
          reports: 1,
        },
      },
      {
        $sort: {
          "reports.createdAt": -1,
        },
      },
    ]);

    const dailyActivityReportCounts = dailyActivityReportList.reduce((sum, officer) => sum + officer.reports.length, 0);

    const hourlyReportList = await HourlyReport.aggregate([
      {
        $match: {
          createdAt: {
            $gte: todayStart,
            $lte: todayEnd,
          },
        },
      },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "officer",
        },
      },
      { $unwind: "$officer" },
      {
        $lookup: {
          from: "sites",
          localField: "clientSiteId",
          foreignField: "_id",
          as: "site",
        },
      },
      { $unwind: "$site" },
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: {
            officerId: "$officer._id",
            siteId: "$site._id",
          },

          firstName: { $first: "$officer.firstName" },
          lastName: { $first: "$officer.lastName" },
          siteName: { $first: "$site.siteName" },
          siteAddress: { $first: "$site.address1" },
          reports: {
            $push: {
              _id: "$_id",
              notes: "$notes",
              attachments: "$attachments",
              createdAt: "$createdAt",
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          officerId: "$_id.officerId",
          siteId: "$_id.siteId",
          firstName: 1,
          lastName: 1,
          siteName: 1,
          siteAddress: 1,
          reportCount: 1,
          reports: 1,
        },
      },
    ]);

    const hourlyReportCounts = hourlyReportList.reduce((sum, officer) => sum + officer.reports.length, 0);

    const openShiftList = await Schedule.aggregate([
      { $unwind: "$dates" },
      {
        $match: {
          "dates.startDateTime": { $lte: now },
          "dates.endDateTime": { $gt: now }
        }
      },
      {
        $lookup: {
          from: "sites",
          localField: "siteId",
          foreignField: "_id",
          as: "site"
        }
      },
      { $unwind: "$site" },
      {
        $project: {
          _id: 1,
          siteName: "$site.siteName",
          siteAddress: "$site.address1",
          startDateTime: "$dates.startDateTime",
          endDateTime: "$dates.endDateTime"
        }
      }
    ]);

    const openShiftCount = openShiftList.length;

    const currentShiftList = await Schedule.aggregate([
      {
        $unwind: "$dates"
      },
      {
        $match: {
          "dates.startDateTime": { $lte: now },
          "dates.endDateTime": { $gt: now }
        }
      },
      {
        $lookup: {
          from: "sites",
          localField: "siteId",
          foreignField: "_id",
          as: "site"
        }
      },
      {
        $unwind: "$site"
      },
      {
        $lookup: {
          from: "officers",
          localField: "officerId",
          foreignField: "_id",
          as: "officer"
        }
      },
      {
        $unwind: {
          path: "$officer",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "officers",
          localField: "absentOfficerId",
          foreignField: "_id",
          as: "absentOfficer"
        }
      },
      {
        $unwind: {
          path: "$absentOfficer",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "activesessions",
          let: {
            officerId: "$officerId",
            siteId: "$siteId"
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$userId", "$$officerId"] },
                    { $eq: ["$clientSiteId", "$$siteId"] },
                    { $eq: ["$isActive", true] }
                  ]
                }
              }
            }
          ],
          as: "activeSession"
        }
      },
      {
        $addFields: {
          activeSession: {
            $arrayElemAt: [
              "$activeSession",
              0
            ]
          }
        }
      },
      {
        $addFields: {
          hasActiveSession: {
            $ifNull: ["$activeSession._id", false]
          }
        }
      },
      {
        $addFields: {
          status: {
            $switch: {
              branches: [
                {
                  case: { $eq: ["$callOff", true] },
                  then: "Call Off"
                },
                {
                  case: "$hasActiveSession",
                  then: "On Duty"
                }
              ],
              default: "Absent"
            }
          }
        }
      },
      {
        $project: {
          _id: 1,
          siteId: 1,
          siteName: "$site.siteName",
          siteAddress: "$site.address1",
          shiftStart: "$dates.startDateTime",
          shiftEnd: "$dates.endDateTime",
          officerId: "$officer._id",
          officerName: {
            $concat: [
              "$officer.firstName",
              " ",
              "$officer.lastName"
            ]
          },
          absentOfficerId: "$absentOfficer._id",
          absentOfficerName: {
            $cond: [
              { $eq: ["$status", "Absent"] },
              {
                $concat: [
                  "$officer.firstName",
                  " ",
                  "$officer.lastName"
                ]
              },
              {
                $cond: [
                  { $ifNull: ["$absentOfficer._id", false] },
                  {
                    $concat: [
                      "$absentOfficer.firstName",
                      " ",
                      "$absentOfficer.lastName"
                    ]
                  },
                  null
                ]
              }
            ]
          },
          absentOfficerEmail: {
            $cond: [
              { $eq: ["$status", "Absent"] },
              "$officer.emailAddress",
              {
                $cond: [
                  { $ifNull: ["$absentOfficer._id", false] },
                  "$absentOfficer.emailAddress",
                  null
                ]
              }
            ]
          },
          absentOfficerPhone: {
            $cond: [
              { $eq: ["$status", "Absent"] },
              "$officer.phoneNumber",
              {
                $cond: [
                  { $ifNull: ["$absentOfficer._id", false] },
                  "$absentOfficer.phoneNumber",
                  null
                ]
              }
            ]
          },
          callOff: 1,
          status: 1,
          activeSessionId: "$activeSession._id"
        }
      },
      {
        $sort: {
          shiftStart: 1,
          siteName: 1
        }
      }

    ]);

    const currentShiftListCount = currentShiftList.length;

    return res.status(200).json({
      success: true,
      message: "Today Statistics Data Fetched Successfully!",
      data: {
        onDutyCount,
        onDutyOfficers: dutyList,

        clientStartDateReminderCount: formattedClientStartDateReminderList.length,
        clientStartDateReminderList: formattedClientStartDateReminderList,

        lateArrivalCount,
        lateArrivalList,

        vacationOfficerCount,
        vacationOfficerList,

        pendingVacationRequests,
        pendingVacationRequestList,

        unsignedDisciplinaryActionCount,
        unsignedDisciplinaryActionList: formattedUnsignedDisciplinaryActionList,

        unsignedSiteMemoCount,
        unsignedSiteMemoList,

        maintenanceReportCounts,
        maintenanceReportList,

        passOnLogCounts,
        passOnLogList,

        incidentReportCounts,
        incidentReportList,

        dailyActivityReportCounts,
        dailyActivityReportList,

        hourlyReportCounts,
        hourlyReportList,

        openShiftCount,
        openShiftList,

        currentShiftList,
        currentShiftListCount
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
};

module.exports.getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const filter = {
      isRead: false,
      type: { $nin: ["quote_request", "reminder", "job_request"] }
    };

    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .populate("officerId", "firstName lastName")
        .populate("toolId", "toolName")
        .populate("siteId", "siteName address1")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),

      Notification.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      message: "Notifications fetched successfully",
      data: notifications,
      pagination: {
        total,
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
};

module.exports.getQuoteAndReminderNotifications = async (req, res) => {
  try {
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const { isRead } = req.query;

    const filter = {
      type: { $in: ["quote_request", "reminder"] },
    };

    if (isRead !== undefined) {
      filter.isRead = isRead === "true";
    }

    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .populate("quoteFormId")
        .populate("officerId", "firstName lastName name email")
        .populate("siteId", "siteName address1")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Notification.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Quote and reminder notifications retrieved successfully",
      data: notifications,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching quote and reminder notifications:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

module.exports.markNotificationAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const notification = await Notification.findById(id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
        data: null
      });
    }
    await Notification.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: null
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
};

module.exports.workOrderContentAdd = async (req, res) => {
  try {
    const { content, title, organizationId } = req.body;

    if (!organizationId) {
      response.success = false;
      response.message = 'Organization ID is required.';
      response.data = null;
      return res.status(400).json(response);
    }
    const existingContent = await WorkorderContent.findOne({ organizationId })

    if (existingContent) {
      response.success = false;
      response.message = 'Work order for this organization already exists.';
      response.data = null;
      return res.status(409).json(response);
    }
    const newContent = new WorkorderContent({
      content,
      title,
      organizationId
    });

    await newContent.save();

    response.success = true;
    response.message = 'Work order content created successfully.';
    response.data = newContent;
    res.status(201).json(response);

  } catch (error) {
    response.success = false;
    response.message = 'Internal Server Error';
    response.data = null;
    res.status(500).json(response);
  }
};

module.exports.workOrderContentUpdate = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const { content, title } = req.body;

    const existingContent = await WorkorderContent.findOne({ organizationId });

    if (!existingContent) {
      response.success = false;
      response.message = 'Work order content not found for this organization.';
      response.data = null;
      return res.status(404).json(response);
    }

    if (content !== undefined) existingContent.content = content;
    if (title !== undefined) existingContent.title = title;

    await existingContent.save();

    response.success = true;
    response.message = 'Work order content updated successfully.';
    response.data = existingContent;
    return res.status(200).json(response);
  } catch (error) {
    response.success = false;
    response.message = 'Internal Server Error';
    response.data = null;
    return res.status(500).json(response);
  }
};

module.exports.getWorkOrderContent = async (req, res) => {
  try {
    const { organizationId } = req.params;

    const content = await WorkorderContent.findOne({ organizationId })
      .populate({
        path: "organizationId",
        select: "firstName lastName emailAddress phoneNumber"
      });

    if (!content) {
      response.success = false;
      response.message = 'Work order content not found.';
      response.data = null;
      return res.status(404).json(response);
    }

    response.success = true;
    response.message = 'Work order content fetched successfully.';
    response.data = content;
    return res.status(200).json(response);

  } catch (error) {
    response.success = false;
    response.message = 'Internal Server Error';
    response.data = null;
    return res.status(500).json(response);
  }
};

const MODELS = [
  {
    model: QuoteForm,
    key: "quoteSubmissions",
    type: "quote",
    label: "Quote Submission",
  },
  {
    model: PhoneCallLead,
    key: "phoneCallLeads",
    label: "Phone Call Lead",
  },
  {
    model: MasterLead,
    key: "coldPhoneCallLeads",
    label: "Cold Phone Call Lead",
  },
  {
    model: EmailEnquiryLead,
    key: "emailEnquiryLeads",
    label: "Email Enquiry Lead",
  },
  {
    model: OpenEmailLead,
    key: "openEmailsLeads",
    label: "Open Email Lead",
  },
  {
    model: SentEmailLead,
    key: "sentEmailLeads",
    label: "Sent Email Lead",
  },
  {
    model: ProspectClientDoc,
    key: "prospectClientDocs",
    label: "Prospect Intake Form",
  },
  {
    model: Booking,
    key: "onlineBookings",
    label: "Online Booking",
  },
  {
    model: UploadedLead,
    key: "apolloLeads",
    label: "Apollo Lead",
  },
  {
    model: Contractor,
    key: "contractors",
    label: "Contractor",
  },
  {
    model: QuoteForm,
    key: "jobQuotes",
    type: "job",
    label: "Job Quote",
  },
];

const LEAD_NOTIFICATION_LINK_LABELS = {
  Quote: "Quote Submission",
  PhoneCall: "Phone Call Lead",
  EmailEnquiry: "Email Enquiry Lead",
  OpenEmail: "Open Email Lead",
  SentEmail: "Sent Email Lead",
  QuoteIndividual: "Email Thread",
  MasterLead: "Master Lead",
};

const stripHtmlTags = (html = "") =>
  String(html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const formatLeadSummary = (doc, item) => {
  if (item.key === "coldPhoneCallLeads") {
    const primaryContact = doc.locations?.[0]?.contactInformation?.contactName;
    return {
      name: doc.companyName || primaryContact || "Cold Lead",
      details:
        [primaryContact, doc.city || doc.locations?.[0]?.city]
          .filter(Boolean)
          .join(" • ") || "Cold Phone Call Lead",
      status: doc.salesStatus || doc.marketingStatus || "New",
    };
  }
  if (item.key === "prospectClientDocs") {
    return {
      name: doc.companyName || doc.contactName || "Prospect Intake",
      details:
        [doc.contactName, doc.typeOfBusiness, doc.city]
          .filter(Boolean)
          .join(" • ") || "Prospect Intake Form",
      status: "Submitted",
    };
  }
  if (item.key === "onlineBookings") {
    const fullName = [doc.userDetails?.firstName, doc.userDetails?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    const amount =
      typeof doc.payment?.totalAmount === "number"
        ? `$${doc.payment.totalAmount.toFixed(2)}`
        : null;
    return {
      name: fullName || doc.userDetails?.email || "Online Booking",
      details:
        [
          doc.siteDetails?.serviceType,
          doc.siteDetails?.guardType,
          doc.siteDetails?.address?.city,
          amount,
        ]
          .filter(Boolean)
          .join(" • ") || "Website Online Booking",
      status: String(doc.payment?.paymentStatus || "pending").toUpperCase(),
    };
  }
  if (item.key === "apolloLeads") {
    const fullName = [doc.firstName, doc.lastName].filter(Boolean).join(" ").trim();
    return {
      name: doc.companyName || fullName || doc.email || "Apollo Lead",
      details:
        [fullName, doc.title, doc.email].filter(Boolean).join(" • ") ||
        "Apollo Lead",
      status: doc.isDownloaded ? "Downloaded" : "New",
    };
  }
  return {
    name: doc.name || doc.company || "N/A",
    details:
      doc.selectService ||
      doc.guardNeeds ||
      doc.notes ||
      doc.email ||
      "N/A",
    status: doc.status === "followUpNeeded" ? "New" : "Follow Up Added",
  };
};

module.exports.getLeadsPanelDashboardStatistics = async (req, res) => {
  try {
    const startOfToday = moment().startOf("day").toDate();
    const endOfToday = moment().endOf("day").toDate();
    const fiveDaysAgo = moment().subtract(5, "days").toDate();
    const sevenDaysAgo = moment().subtract(7, "days").toDate();
    const oneMonthAgo = moment().subtract(1, "month").toDate();
    const counts = {};
    const todayCounts = {};

    const followUpModels = MODELS.filter(
      (item) => !["coldPhoneCallLeads", "prospectClientDocs", "onlineBookings", "apolloLeads", "jobQuotes"].includes(item.key)
    );
    const recentLeadModels = MODELS.filter((item) => item.key !== "jobQuotes");
    const reminderModels = followUpModels;
    const leadLinkTypes = Object.keys(LEAD_NOTIFICATION_LINK_LABELS);

    const [
      ,
      followUpCounts,
      recentActivityData,
      reminderData,
      contractFacetRes,
      unsignedContractsRaw,
      recentBookingsRaw,
      inboundMessagesList,
    ] = await Promise.all([
      Promise.all(
        MODELS.map(async (item) => {
          const todayFilter = {
            createdAt: { $gte: startOfToday, $lte: endOfToday },
          };
          if (item.type) todayFilter.type = item.type;

          const [total, today] = await Promise.all([
            item.type
              ? item.model.countDocuments({ type: item.type })
              : item.model.estimatedDocumentCount(),
            item.model.countDocuments(todayFilter),
          ]);

          counts[item.key] = total;
          todayCounts[item.key] = today;
        })
      ),

      Promise.all(
        followUpModels.map((item) => {
          const filter = { status: "followUpNeeded" };
          if (item.type) filter.type = item.type;
          return item.model.countDocuments(filter);
        })
      ),

      Promise.all(
        recentLeadModels.map(async (item) => {
          const filter = { createdAt: { $gte: sevenDaysAgo } };
          if (item.type) filter.type = item.type;

          const data = await item.model
            .find(filter)
            .sort({ createdAt: -1 })
            .limit(5)
            .select(
              "name company companyName contactName firstName lastName title email selectService guardNeeds notes status salesStatus marketingStatus isDownloaded typeOfBusiness city locations.contactInformation.contactName locations.city userDetails.firstName userDetails.lastName userDetails.email siteDetails.serviceType siteDetails.guardType siteDetails.address.city payment.totalAmount payment.paymentStatus createdAt"
            )
            .lean();

          return data.map((doc) => {
            const summary = formatLeadSummary(doc, item);
            return {
              id: doc._id,
              key: item.key,
              name: summary.name,
              type: item.label,
              details: summary.details,
              time: moment(doc.createdAt).fromNow(),
              status: summary.status,
              createdAt: doc.createdAt,
            };
          });
        })
      ),

      Promise.all(
        reminderModels.map(async (item) => {
          const filter = {
            reminderStatus: true,
            reminderTime: { $ne: null },
            reminderDuration: { $ne: "none" },
          };
          if (item.type) filter.type = item.type;

          const data = await item.model
            .find(filter)
            .sort({ reminderTime: 1 })
            .limit(5)
            .select("company name reminderTime reminderComment phoneNumber")
            .lean();

          return data.map((doc) => ({
            id: doc._id,
            name: `${doc.company || doc.name} (${item.label} Follow-up)`,
            time: moment(doc.reminderTime, "YYYY-MM-DD hh:mm A").format(
              "MMMM D, YYYY h:mm A"
            ),
            notes: doc.reminderComment || "",
            contact: `${doc.name || ""} (${doc.phoneNumber || ""})`,
            reminderDate: moment(
              doc.reminderTime,
              "YYYY-MM-DD hh:mm A"
            ).toDate(),
          }));
        })
      ),

      AutomatedContract.aggregate([
        {
          $facet: {
            total: [{ $count: "c" }],
            signed: [{ $match: { clientSigned: true } }, { $count: "c" }],
            unsigned: [{ $match: { clientSigned: false } }, { $count: "c" }],
            pendingPayment: [
              {
                $match: {
                  includePaymentPages: true,
                  clientSignedPaymentPdf: false,
                },
              },
              { $count: "c" },
            ],
          },
        },
      ]),

      AutomatedContract.find({
        clientSigned: false,
        createdAt: { $gte: oneMonthAgo },
      })
        .sort({ createdAt: -1 })
        .limit(15)
        .select(
          "_id recipients clientSigned clientSignedPaymentPdf includePaymentPages oldPdf createdAt"
        )
        .lean(),

      Booking.find({ createdAt: { $gte: oneMonthAgo } })
        .sort({ createdAt: -1 })
        .limit(8)
        .select(
          "userDetails.firstName userDetails.lastName userDetails.email userDetails.phone siteDetails.serviceType siteDetails.guardType siteDetails.isEmergency siteDetails.address.city siteDetails.address.state jobDetails.guards jobDetails.hours jobDetails.date payment.totalAmount payment.paymentStatus createdAt"
        )
        .lean(),

      EmailMessage.find({
        direction: "inbound",
        createdAt: { $gte: oneMonthAgo },
        notificationLinkType: {
          $nin: ["Officer", "Client", "Individual", "Job", "JobIndividual"],
        },
        contextModel: {
          $nin: ["Officer", "Job", "Individual", "JobIndividual"],
        },
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .select("contextId thread notificationLinkType contextModel")
        .lean(),
    ]);

    let candidateThreads = [];
    const inboundContextIds = [
      ...new Set(
        (inboundMessagesList || [])
          .map((m) => m.contextId)
          .filter(Boolean)
          .map((id) => id.toString())
      ),
    ].map((id) => new mongoose.Types.ObjectId(id));

    const quoteIndivThreadIds = [
      ...new Set(
        (inboundMessagesList || [])
          .filter(
            (m) =>
              !m.contextId &&
              (m.notificationLinkType === "QuoteIndividual" ||
                m.contextModel === "QuoteIndividual")
          )
          .map((m) => m.thread)
          .filter(Boolean)
          .map((id) => id.toString())
      ),
    ].map((id) => new mongoose.Types.ObjectId(id));

    if (inboundContextIds.length > 0 || quoteIndivThreadIds.length > 0) {
      const orClauses = [];
      if (inboundContextIds.length > 0) {
        orClauses.push({ contextId: { $in: inboundContextIds } });
      }
      if (quoteIndivThreadIds.length > 0) {
        orClauses.push({ thread: { $in: quoteIndivThreadIds } });
      }

      candidateThreads = await EmailMessage.aggregate([
        { $match: { $or: orClauses } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: { $ifNull: ["$contextId", "$thread"] },
            threadId: { $first: "$thread" },
            contextId: { $first: "$contextId" },
            latestDirection: { $first: "$direction" },
            latestFrom: { $first: "$from" },
            latestSubject: { $first: "$subject" },
            latestText: { $first: "$text" },
            latestCreatedAt: { $first: "$createdAt" },
            notificationLinkType: { $first: "$notificationLinkType" },
            contextModel: { $first: "$contextModel" },
            hasInbound: {
              $max: { $cond: [{ $eq: ["$direction", "inbound"] }, 1, 0] },
            },
          },
        },
        {
          $match: {
            $or: [
              {
                latestDirection: "inbound",
                latestCreatedAt: { $gte: oneMonthAgo },
              },
              { hasInbound: 1, latestCreatedAt: { $gte: sevenDaysAgo } },
            ],
          },
        },
        { $sort: { latestDirection: 1, latestCreatedAt: -1 } },
        { $limit: 20 },
      ]);
    } else {
      candidateThreads = [];
    }

    const followUpNeededCount = followUpCounts.reduce(
      (sum, count) => sum + count,
      0
    );

    const recentActivity = recentActivityData
      .flat()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 25);

    const upcomingReminders = reminderData
      .flat()
      .filter((r) => r.reminderDate && new Date(r.reminderDate) >= oneMonthAgo)
      .sort((a, b) => new Date(a.reminderDate) - new Date(b.reminderDate))
      .slice(0, 10);

    const facetCounts = contractFacetRes?.[0] || {};
    const contractsSummary = {
      total: facetCounts.total?.[0]?.c || 0,
      signed: facetCounts.signed?.[0]?.c || 0,
      unsigned: facetCounts.unsigned?.[0]?.c || 0,
      pendingPayment: facetCounts.pendingPayment?.[0]?.c || 0,
    };

    const unsignedContracts = unsignedContractsRaw.map((c) => ({
      _id: c._id,
      recipients: c.recipients || [],
      includePaymentPages: Boolean(c.includePaymentPages),
      clientSigned: Boolean(c.clientSigned),
      clientSignedPaymentPdf: Boolean(c.clientSignedPaymentPdf),
      oldPdf: c.oldPdf || null,
      createdAt: c.createdAt,
      time: moment(c.createdAt).fromNow(),
    }));

    const recentBookings = (recentBookingsRaw || []).map((b) => {
      const customerName = [b.userDetails?.firstName, b.userDetails?.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();
      return {
        _id: b._id,
        customerName: customerName || b.userDetails?.email || "Guest",
        email: b.userDetails?.email || "",
        phone: b.userDetails?.phone || "",
        serviceType: b.siteDetails?.serviceType || "Security Service",
        guardType: b.siteDetails?.guardType || "",
        isEmergency: Boolean(b.siteDetails?.isEmergency),
        city: b.siteDetails?.address?.city || "",
        state: b.siteDetails?.address?.state || "",
        guards: b.jobDetails?.guards || null,
        hours: b.jobDetails?.hours || null,
        jobDate: b.jobDetails?.date || null,
        totalAmount: b.payment?.totalAmount ?? null,
        paymentStatus: b.payment?.paymentStatus || "pending",
        createdAt: b.createdAt,
        time: moment(b.createdAt).fromNow(),
      };
    });

    // Verify contextIds against actual Lead collections so no non-lead emails leak in
    const contextIdsToVerify = (candidateThreads || [])
      .map((t) => t.contextId)
      .filter(Boolean);

    const contextLeadMap = new Map();
    if (contextIdsToVerify.length > 0) {
      const [
        quoteDocs,
        phoneDocs,
        enquiryDocs,
        openEmailDocs,
        sentEmailDocs,
        masterDocs,
      ] = await Promise.all([
        QuoteForm.find({
          _id: { $in: contextIdsToVerify },
          type: "quote",
          isClosed: { $ne: true },
          isArchived: { $ne: true },
        })
          .select("_id")
          .lean(),
        PhoneCallLead.find({
          _id: { $in: contextIdsToVerify },
          isClosed: { $ne: true },
          isArchived: { $ne: true },
        })
          .select("_id")
          .lean(),
        EmailEnquiryLead.find({
          _id: { $in: contextIdsToVerify },
          isClosed: { $ne: true },
          isArchived: { $ne: true },
        })
          .select("_id")
          .lean(),
        OpenEmailLead.find({
          _id: { $in: contextIdsToVerify },
          isClosed: { $ne: true },
          isArchived: { $ne: true },
        })
          .select("_id")
          .lean(),
        SentEmailLead.find({
          _id: { $in: contextIdsToVerify },
          isClosed: { $ne: true },
          isArchived: { $ne: true },
        })
          .select("_id")
          .lean(),
        MasterLead.find({
          _id: { $in: contextIdsToVerify },
          isClosed: { $ne: true },
          isArchived: { $ne: true },
        })
          .select("_id")
          .lean(),
      ]);

      quoteDocs.forEach((d) =>
        contextLeadMap.set(d._id.toString(), {
          linkType: "Quote",
          label: "Quote Submission",
        })
      );
      phoneDocs.forEach((d) =>
        contextLeadMap.set(d._id.toString(), {
          linkType: "PhoneCall",
          label: "Phone Call Lead",
        })
      );
      enquiryDocs.forEach((d) =>
        contextLeadMap.set(d._id.toString(), {
          linkType: "EmailEnquiry",
          label: "Email Enquiry Lead",
        })
      );
      openEmailDocs.forEach((d) =>
        contextLeadMap.set(d._id.toString(), {
          linkType: "OpenEmail",
          label: "Open Email Lead",
        })
      );
      sentEmailDocs.forEach((d) =>
        contextLeadMap.set(d._id.toString(), {
          linkType: "SentEmail",
          label: "Sent Email Lead",
        })
      );
      masterDocs.forEach((d) =>
        contextLeadMap.set(d._id.toString(), {
          linkType: "MasterLead",
          label: "Cold Phone Call Lead",
        })
      );
    }

    const emailThreadResponses = (candidateThreads || [])
      .map((t) => {
        let resolvedLinkType = t.notificationLinkType;
        let leadType = LEAD_NOTIFICATION_LINK_LABELS[resolvedLinkType];

        if (t.contextId) {
          const matchedLead = contextLeadMap.get(t.contextId.toString());
          if (!matchedLead) {
            return null;
          }
          resolvedLinkType = matchedLead.linkType;
          leadType = matchedLead.label;
        } else if (
          t.notificationLinkType !== "QuoteIndividual" &&
          t.contextModel !== "QuoteIndividual"
        ) {
          return null;
        } else {
          resolvedLinkType = "QuoteIndividual";
          leadType = "Email Thread";
        }

        const needsReply = t.latestDirection === "inbound";
        const rawText =
          (t.latestText && t.latestText.trim()) ||
          stripHtmlTags(t.latestHtml);
        const snippet =
          rawText.length > 140 ? `${rawText.slice(0, 140)}...` : rawText;

        return {
          threadId: t.threadId || t._id,
          contextId: t.contextId || null,
          notificationLinkType: resolvedLinkType,
          leadType: leadType || "Lead",
          subject: t.latestSubject || "(No Subject)",
          from: t.latestFrom || "Prospect",
          snippet: snippet || "Prospect replied to email thread.",
          needsReply,
          repliedAt: t.latestCreatedAt,
          time: moment(t.latestCreatedAt).fromNow(),
        };
      })
      .filter(Boolean);

    const unrepliedEmailCount = emailThreadResponses.filter(
      (r) => r.needsReply
    ).length;

    return res.status(200).json({
      success: true,
      message: "Dashboard Statistics Fetched Successfully!",
      data: {
        counts,
        todayCounts,
        followUpNeededCount,
        contractsSummary,
        unsignedContracts,
        recentBookings,
        emailThreadResponses,
        unrepliedEmailCount,
        recentActivity,
        upcomingReminders,
      },
    });
  } catch (error) {
    console.log("Dashboard Statistics Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};