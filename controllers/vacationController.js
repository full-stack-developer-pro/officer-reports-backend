const Vacation = require("../models/vacationRequestModel");
const Schedule = require('../models/scheduleModel');
const Officer = require("../models/officersModel");
const response = require("../services/response");
const moment = require("moment");
const mongoose = require("mongoose");
const NotificationService = require("../services/notificationService");
const {
  sendVacationRequestNotification,
  sendVacationCoverageCancelledEmail,
  sendVacationCoverageAssignedEmail,
  sendVacationCoverageAcceptedAdminEmail,
  sendVacationCoverageAcceptedOfficerEmail,
  sendVacationApprovedOriginalOfficerEmail,
} = require("../services/emailService");

module.exports.vacationRequestCreate = async (req, res) => {
  try {
    const { reason, emailAddress, phone, startDate, endDate, startTime, endTime, userId, leaveType, isHalfDay } = req.body;

    const reportData = new Vacation({
      reason,
      emailAddress,
      phone,
      startDate,
      endDate,
      startTime,
      endTime,
      userId,
      leaveType,
      isHalfDay
    });

    const savedData = await reportData.save();

    try {
      const adminEmail = "teamsupport@securitybasegroup.com";
      await sendVacationRequestNotification(adminEmail, savedData);
    } catch (emailError) {
      console.error("Error sending vacation request notification email:", emailError);
    }

    return res.status(201).json({ success: true, message: "vacation details submitted.", data: savedData });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
  }
};

module.exports.vacationGetById = async (req, res) => {
  try {
    const { _id } = req.params;

    const getData = await Vacation.findById(_id)
      .populate({
        path: "userId",
        select: "firstName lastName emailAddress phoneNumber",
      })
      .populate({
        path: "relievingOfficerId",
        select: "firstName lastName emailAddress phoneNumber",
      })
      .populate({
        path: "acceptedBy",
        select: "firstName lastName emailAddress phoneNumber role",
      })
      .populate({
        path: "coverageApplicants.officerId",
        select: "firstName lastName emailAddress phoneNumber employeeNumber",
      });

    if (!getData || getData.length === 0) {
      response.success = false;
      response.message = "Data Not Found.";
      response.data = null;
      return res.status(404).json(response);
    } else {
      response.success = true;
      response.message = "Data Get Successfully.";
      response.data = getData;
      return res.status(200).json(response);
    }
  } catch (error) {
    response.success = false;
    response.message = "Internal Server Error";
    response.data = null;
    return res.status(500).json(response);
  }
};

exports.getAllVacations = async (req, res) => {
  try {
    const today = moment().format("YYYY-MM-DD");
    const { officerId, userId, officer, fromDate, toDate, page, limit } = req.query;

    const filter = { isDeleted: false };
    const selectedOfficer = officerId || userId || officer;

    if (selectedOfficer) {
      if (mongoose.Types.ObjectId.isValid(selectedOfficer)) {
        filter.userId = selectedOfficer;
      } else {
        const foundOfficers = await Officer.find({
          $or: [
            { firstName: { $regex: selectedOfficer.trim(), $options: "i" } },
            { lastName: { $regex: selectedOfficer.trim(), $options: "i" } }
          ]
        }).select("_id");
        filter.userId = { $in: foundOfficers.map(o => o._id) };
      }
    }

    const normalizeDateStr = (val) => {
      if (!val || typeof val !== "string") return null;
      const trimmed = val.trim();
      if (!trimmed) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
      const parsed = moment(trimmed);
      return parsed.isValid() ? parsed.format("YYYY-MM-DD") : trimmed;
    };

    let startStr = normalizeDateStr(fromDate);
    let endStr = normalizeDateStr(toDate);

    if (startStr && endStr && startStr > endStr) {
      const temp = startStr;
      startStr = endStr;
      endStr = temp;
    }

    const dateConditions = [];
    if (startStr && endStr) {
      dateConditions.push(
        { startDate: { $lte: endStr } },
        { endDate: { $gte: startStr } }
      );
    } else if (startStr) {
      dateConditions.push({ endDate: { $gte: startStr } });
    } else if (endStr) {
      dateConditions.push({ startDate: { $lte: endStr } });
    }

    const upcomingQuery = {
      ...filter,
      $and: [
        { endDate: { $gte: today } },
        ...dateConditions
      ]
    };

    const pastQuery = {
      ...filter,
      $and: [
        { endDate: { $lt: today } },
        ...dateConditions
      ]
    };

    const upcoming = await Vacation.find(upcomingQuery)
      .populate("userId", "firstName lastName emailAddress phoneNumber")
      .populate("relievingOfficerId", "firstName lastName emailAddress phoneNumber")
      .populate("acceptedBy", "firstName lastName emailAddress phoneNumber role")
      .populate("coverageApplicants.officerId", "firstName lastName emailAddress phoneNumber employeeNumber")
      .sort({ startDate: 1 })
      .lean();

    const past = await Vacation.find(pastQuery)
      .populate("userId", "firstName lastName emailAddress phoneNumber")
      .populate("relievingOfficerId", "firstName lastName emailAddress phoneNumber")
      .populate("acceptedBy", "firstName lastName emailAddress phoneNumber role")
      .populate("coverageApplicants.officerId", "firstName lastName emailAddress phoneNumber employeeNumber")
      .sort({ startDate: -1 })
      .lean();

    let vacationRequests = [
      ...upcoming.map(item => ({
        ...item,
        requestType: "upcoming"
      })),
      ...past.map(item => ({
        ...item,
        requestType: "past"
      }))
    ];

    const total = vacationRequests.length;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    let pagination = null;
    if (pageNum && limitNum) {
      const startIndex = (pageNum - 1) * limitNum;
      const endIndex = startIndex + limitNum;
      vacationRequests = vacationRequests.slice(startIndex, endIndex);

      pagination = {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      };
    }

    return res.status(200).json({
      success: true,
      message: "Data retrieved successfully.",
      data: vacationRequests,
      pagination
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong.",
      error: error.message
    });
  }
};

module.exports.getAllVacationsByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    const getData = await Vacation.find({ userId: userId })
      .populate("relievingOfficerId", "firstName lastName emailAddress phoneNumber")
      .populate("acceptedBy", "firstName lastName emailAddress phoneNumber role")
      .populate("coverageApplicants.officerId", "firstName lastName emailAddress phoneNumber employeeNumber");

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

function subtractVacationFromSlot(slot, vacStartMoment, vacEndMoment) {
  const shiftStart = moment.utc(slot.startDateTime);
  const shiftEnd = moment.utc(slot.endDateTime);

  if (vacEndMoment.isSameOrBefore(shiftStart) || vacStartMoment.isSameOrAfter(shiftEnd)) {
    return [slot];
  }

  if (vacStartMoment.isSameOrBefore(shiftStart) && vacEndMoment.isSameOrAfter(shiftEnd)) {
    return [];
  }

  if (vacStartMoment.isSameOrBefore(shiftStart) && vacEndMoment.isAfter(shiftStart) && vacEndMoment.isBefore(shiftEnd)) {
    const updatedSlot = slot.toObject ? slot.toObject() : { ...slot };
    updatedSlot.startDateTime = vacEndMoment.toDate();
    return [updatedSlot];
  }

  if (vacStartMoment.isAfter(shiftStart) && vacStartMoment.isBefore(shiftEnd) && vacEndMoment.isSameOrAfter(shiftEnd)) {
    const updatedSlot = slot.toObject ? slot.toObject() : { ...slot };
    updatedSlot.endDateTime = vacStartMoment.toDate();
    return [updatedSlot];
  }

  if (vacStartMoment.isAfter(shiftStart) && vacEndMoment.isBefore(shiftEnd)) {
    const slot1 = slot.toObject ? slot.toObject() : { ...slot };
    const slot2 = slot.toObject ? slot.toObject() : { ...slot };
    delete slot2._id;

    slot1.startDateTime = shiftStart.toDate();
    slot1.endDateTime = vacStartMoment.toDate();

    slot2.startDateTime = vacEndMoment.toDate();
    slot2.endDateTime = shiftEnd.toDate();

    return [slot1, slot2];
  }

  return [slot];
}

module.exports.updateStatus = async (req, res) => {
  try {
    const { _id } = req.params;
    const { vacationRequestStatus, action } = req.body;

    const isCoverageAccept =
      action === "acceptCoverage" || vacationRequestStatus === "Coverage Accepted";

    if (isCoverageAccept) {
      const existingVacation = await Vacation.findById(_id);
      if (!existingVacation) {
        return res.status(404).json({
          success: false,
          msg: "Vacation not found",
          data: null,
        });
      }

      if (
        existingVacation.vacationRequestStatus === "Approved" ||
        existingVacation.vacationRequestStatus === "Rejected"
      ) {
        return res.status(400).json({
          success: false,
          msg: `Vacation request is already ${existingVacation.vacationRequestStatus.toLowerCase()}.`,
          data: null,
        });
      }

      const authUser = req.info;
      const applicantId =
        req.body.relievingOfficerId || req.body.applicantOfficerId || authUser?._id;

      if (!applicantId) {
        return res.status(400).json({
          success: false,
          msg: "Officer ID is required to accept coverage.",
          data: null,
        });
      }

      const alreadyApplied = (existingVacation.coverageApplicants || []).some(
        (a) => String(a.officerId) === String(applicantId)
      );
      if (alreadyApplied) {
        return res.status(400).json({
          success: false,
          msg: "You have already accepted this coverage request. It is pending admin approval.",
          data: null,
        });
      }

      const updatedCoverage = await Vacation.findByIdAndUpdate(
        _id,
        {
          $push: {
            coverageApplicants: {
              officerId: applicantId,
              appliedAt: new Date(),
            },
          },
          $set: {
            vacationRequestStatus: "Coverage Accepted",
            acceptedBy: applicantId,
            acceptedByType: "relievingOfficer",
            acceptedByRole: authUser?.role || "officer",
            acceptedAt: new Date(),
          },
        },
        { new: true }
      )
        .populate("userId", "firstName lastName emailAddress phoneNumber")
        .populate("relievingOfficerId", "firstName lastName emailAddress phoneNumber")
        .populate("acceptedBy", "firstName lastName emailAddress phoneNumber role")
        .populate("coverageApplicants.officerId", "firstName lastName emailAddress phoneNumber employeeNumber");

      // Notify admins (API, Push, Email) and only the accepting officer (Push, Email)
      try {
        const acceptingOfficer =
          (updatedCoverage.coverageApplicants || []).find(
            (a) => String(a.officerId?._id || a.officerId) === String(applicantId)
          )?.officerId ||
          (await Officer.findById(applicantId).select("firstName lastName emailAddress").lean());

        const acceptingName =
          `${acceptingOfficer?.firstName || "Officer"} ${acceptingOfficer?.lastName || ""}`.trim();
        const originalName =
          `${updatedCoverage.userId?.firstName || "Officer"} ${updatedCoverage.userId?.lastName || ""}`.trim();
        const dateRange = updatedCoverage.startDate
          ? `${moment.utc(updatedCoverage.startDate).format("MMM D, YYYY")}${
              updatedCoverage.endDate && updatedCoverage.endDate !== updatedCoverage.startDate
                ? ` - ${moment.utc(updatedCoverage.endDate).format("MMM D, YYYY")}`
                : ""
            }`
          : "";
        const adminTitle = "Coverage Accepted — Approval Needed";
        const adminMsg = `${acceptingName} accepted shift coverage for ${originalName}${dateRange ? ` (${dateRange})` : ""}. Pending admin approval.`;
        const reviewLink = `https://officer-apps.vercel.app/officers/vacation-request?id=${updatedCoverage._id}`;

        await NotificationService.createNotification({
          title: adminTitle,
          message: adminMsg,
          type: "vacation_request",
          officerId: applicantId,
        });

        try {
          const admins = await Officer.find({
            role: { $in: ["admin", "superadmin", "leadAdmin"] },
            isActive: { $ne: false },
          })
            .select("_id")
            .lean();
          const adminIds = admins.map((a) => a._id);
          if (adminIds.length > 0) {
            await NotificationService.sendToMultipleUsers(
              adminIds,
              adminTitle,
              adminMsg,
              { type: "vacation_request", vacationId: String(updatedCoverage._id) },
              reviewLink
            );
          }
        } catch (pushErr) {
          console.error("Error sending admin push for coverage acceptance:", pushErr.message);
        }

        await sendVacationCoverageAcceptedAdminEmail({
          adminEmail: "teamsupport@securitybasegroup.com",
          acceptingOfficer,
          originalOfficer: updatedCoverage.userId,
          vacation: updatedCoverage,
        });

        try {
          await NotificationService.sendToUser(
            applicantId,
            "Coverage Submitted — Pending Approval",
            `Your coverage request for ${originalName} has been sent to admin for approval. We will notify you once approved.`,
            { type: "vacation_coverage", vacationId: String(updatedCoverage._id) },
            "https://officer-panel.vercel.app/dashboard/vacation-coverage"
          );
        } catch (officerPushErr) {
          console.error("Error sending officer push for coverage acceptance:", officerPushErr.message);
        }

        await sendVacationCoverageAcceptedOfficerEmail({
          acceptingOfficer,
          originalOfficer: updatedCoverage.userId,
          vacation: updatedCoverage,
        });
      } catch (notifyErr) {
        console.error("Error sending coverage acceptance notifications:", notifyErr);
      }

      return res.status(200).json({
        success: true,
        msg: "Coverage accepted and sent to admin for approval.",
        data: updatedCoverage,
      });
    }

    const query = { _id };
    if (vacationRequestStatus === "Approved") {
      query.vacationRequestStatus = { $ne: "Approved" };
    }

    const updateData = { ...req.body };

    if (vacationRequestStatus === "Approved" || vacationRequestStatus === undefined) {
      const authUser = req.info;
      const isAdminRole = authUser && ["admin", "superadmin", "leadAdmin"].includes(authUser.role);
      const isOfficerRole = authUser && authUser.role === "officer";

      if (!updateData.acceptedByType) {
        if (isAdminRole) {
          updateData.acceptedByType = "admin";
        } else if (isOfficerRole) {
          updateData.acceptedByType = "relievingOfficer";
        }
      }

      if ((vacationRequestStatus === undefined || !updateData.acceptedBy) && authUser?._id) {
        updateData.acceptedBy = authUser._id;
      }

      if (!updateData.acceptedByRole && authUser?.role) {
        updateData.acceptedByRole = authUser.role;
      }

      if (!updateData.acceptedAt) {
        updateData.acceptedAt = new Date();
      }

      if (updateData.acceptedByType === "relievingOfficer" && !updateData.relievingOfficerId && authUser?._id) {
        updateData.relievingOfficerId = authUser._id;
      }
    } else if (vacationRequestStatus === "Pending") {
      updateData.acceptedBy = null;
      updateData.acceptedByType = null;
      updateData.acceptedByRole = null;
      updateData.acceptedAt = null;
    }

    const updatedVacation = await Vacation.findOneAndUpdate(
      query,
      updateData,
      { new: true }
    )
      .populate("userId", "firstName lastName emailAddress phoneNumber")
      .populate("relievingOfficerId", "firstName lastName emailAddress phoneNumber")
      .populate("acceptedBy", "firstName lastName emailAddress phoneNumber role")
      .populate("coverageApplicants.officerId", "firstName lastName emailAddress phoneNumber employeeNumber");

            // Send notification to the relieving officer whenever a relieving officer is assigned
        // Covers two cases:
        //   1) Vacation is approved and relievingOfficerId is present
        //   2) A relievingOfficerId is supplied (assignment) regardless of status change
        const shouldNotify =
          updatedVacation &&
          ((vacationRequestStatus === "Approved" && updatedVacation.relievingOfficerId) ||
            (!!req.body.relievingOfficerId));
        if (updatedVacation && shouldNotify) {
          try {
            const relievingOfficerId =
              updatedVacation.relievingOfficerId?._id || updatedVacation.relievingOfficerId;
            const assignedSchedules = relievingOfficerId
              ? await Schedule.find({
                vacationId: updatedVacation._id,
                officerId: relievingOfficerId,
              }).populate("siteId", "siteName address1 address2 city state postalCode")
              : [];
            const shifts = assignedSchedules.flatMap((schedule) => {
              const site = schedule.siteId;
              const siteAddress = site
                ? [
                  site.address1,
                  site.address2,
                  site.city,
                  [site.state, site.postalCode].filter(Boolean).join(" "),
                ]
                  .filter(Boolean)
                  .join(", ")
                : "";

              return schedule.dates.map((shift) => ({
                startDateTime: shift.startDateTime,
                endDateTime: shift.endDateTime,
                siteName: site?.siteName,
                siteAddress,
              }));
            });

            await sendVacationCoverageAssignedEmail({
              relievingOfficer: updatedVacation.relievingOfficerId,
              originalOfficer: updatedVacation.userId,
              shifts,
              vacation: updatedVacation,
            });
          } catch (notifyError) {
            console.error('Error sending vacation coverage assignment email:', notifyError);
          }
        }

        if (updatedVacation && vacationRequestStatus === "Approved") {
          try {
            const origOfficer = updatedVacation.userId;
            const origId = origOfficer?._id || origOfficer;
            const relOfficer = updatedVacation.relievingOfficerId;
            const relId = relOfficer?._id || relOfficer;
            const origName =
              `${origOfficer?.firstName || "Officer"} ${origOfficer?.lastName || ""}`.trim();

            if (origOfficer?.emailAddress) {
              await sendVacationApprovedOriginalOfficerEmail({
                originalOfficer: origOfficer,
                relievingOfficer: relOfficer,
                vacation: updatedVacation,
              });
            }

            if (origId) {
              try {
                await NotificationService.sendToUser(
                  origId,
                  "Leave Request Approved",
                  "Your leave request has been approved by management.",
                  { type: "vacation_approved", vacationId: String(updatedVacation._id) },
                  "https://officer-panel.vercel.app/dashboard"
                );
              } catch (origPushErr) {
                console.error("Error sending leave approved push to original officer:", origPushErr.message);
              }
            }

            if (relId) {
              try {
                await NotificationService.sendToUser(
                  relId,
                  "Coverage Approved & Assigned",
                  `Your shift coverage for ${origName} has been approved by admin.`,
                  { type: "vacation_coverage_approved", vacationId: String(updatedVacation._id) },
                  "https://officer-panel.vercel.app/dashboard/vacation-coverage"
                );
              } catch (relPushErr) {
                console.error("Error sending coverage approved push to relieving officer:", relPushErr.message);
              }
            }
          } catch (approvalNotifyErr) {
            console.error("Error sending final approval notifications:", approvalNotifyErr);
          }
        }
        if (!updatedVacation) {
      const existingVacation = await Vacation.findById(_id).select("vacationRequestStatus");

      if (existingVacation?.vacationRequestStatus === "Approved") {
        return res.status(400).json({
          success: false,
          msg: "Vacation request is already approved.",
          data: null,
        });
      }

      return res.status(404).json({
        success: false,
        msg: "Vacation not found",
        data: null,
      });
    }

    if (vacationRequestStatus === "Approved" || updatedVacation.vacationRequestStatus === "Approved") {
      const { userId, startDate, endDate, startTime, endTime } = updatedVacation;

      const vacationStart = moment.utc(startDate).startOf("day");
      const vacationEnd = moment.utc(endDate).endOf("day");

      const schedules = await Schedule.find({ officerId: userId }).populate(
        "siteId",
        "siteName address1 address2 city state postalCode"
      );

      const hasTime = Boolean(startTime && endTime);

      for (const schedule of schedules) {
        let updatedDates = [];

        if (hasTime) {
          const [startH, startM] = startTime.split(":").map(Number);
          const [endH, endM] = endTime.split(":").map(Number);

          for (const d of schedule.dates) {
            const slotDate = moment.utc(d.date || d.startDateTime).startOf("day");

            if (slotDate.isSameOrAfter(vacationStart, "day") && slotDate.isSameOrBefore(vacationEnd, "day")) {
              const vacStartMoment = slotDate.clone().hours(startH).minutes(startM).seconds(0).milliseconds(0);
              let vacEndMoment = slotDate.clone().hours(endH).minutes(endM).seconds(0).milliseconds(0);

              if (vacEndMoment.isSameOrBefore(vacStartMoment)) {
                vacEndMoment.add(1, "day");
              }

              const remainingSlots = subtractVacationFromSlot(d, vacStartMoment, vacEndMoment);
              updatedDates.push(...remainingSlots);
            } else {
              updatedDates.push(d);
            }
          }
        } else {
          updatedDates = schedule.dates.filter((d) => {
            const slotDate = moment.utc(d.date || d.startDateTime).startOf("day");
            const isCovered =
              slotDate.isSameOrAfter(vacationStart, "day") &&
              slotDate.isSameOrBefore(vacationEnd, "day");
            return !isCovered;
          });
        }

        if (updatedDates.length === 0) {
          await Schedule.findByIdAndDelete(schedule._id);
          continue;
        }

        updatedDates.sort((a, b) => new Date(a.startDateTime) - new Date(b.startDateTime));

        schedule.dates = updatedDates;
        schedule.from = updatedDates[0].date || updatedDates[0].startDateTime;
        schedule.to = updatedDates[updatedDates.length - 1].date || updatedDates[updatedDates.length - 1].startDateTime;

        await schedule.save();
      }

      const originalOfficerId = updatedVacation.userId?._id || updatedVacation.userId;
      if (
        vacationRequestStatus === "Approved" &&
        originalOfficerId
      ) {
        try {
          const assignedSchedules = await Schedule.find({
            vacationId: updatedVacation._id,
            officerId: { $ne: originalOfficerId },
          })
            .populate("officerId", "firstName lastName emailAddress")
            .populate("siteId", "siteName address1 address2 city state postalCode");
          const shiftsByOfficer = new Map();

          for (const schedule of assignedSchedules) {
            const officer = schedule.officerId;
            if (!officer?._id) continue;

            const officerId = officer._id.toString();
            if (!shiftsByOfficer.has(officerId)) {
              shiftsByOfficer.set(officerId, { officer, shifts: [] });
            }

            const site = schedule.siteId;
            const siteAddress = site
              ? [
                site.address1,
                site.address2,
                site.city,
                [site.state, site.postalCode].filter(Boolean).join(" "),
              ]
                .filter(Boolean)
                .join(", ")
              : "";

            for (const shift of schedule.dates) {
              shiftsByOfficer.get(officerId).shifts.push({
                startDateTime: shift.startDateTime,
                endDateTime: shift.endDateTime,
                siteName: site?.siteName,
                siteAddress,
              });
            }
          }

          for (const { officer, shifts } of shiftsByOfficer.values()) {
            if (!shifts.length) continue;
            await sendVacationCoverageAssignedEmail({
              relievingOfficer: officer,
              originalOfficer: updatedVacation.userId,
              shifts,
              vacation: updatedVacation,
            });
          }
        } catch (notificationError) {
          console.error("Error retrieving assigned vacation coverage schedules:", notificationError);
        }
      }
    }

    return res.status(200).json({
      success: true,
      msg: "Vacation status updated successfully",
      data: updatedVacation,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      msg: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.deleteVacation = async (req, res) => {
  try {
    const { _id } = req.params;

    const vacation = await Vacation.findById(_id);

    if (!vacation) {
      return res.status(404).json({
        success: false,
        message: "Vacation not found.",
        data: null,
      });
    }

    const isAccepted = vacation.vacationRequestStatus === "Approved" || Boolean(vacation.acceptedBy);
    const hasRelievingOfficer = Boolean(vacation.relievingOfficerId);

    const candidateSchedules = await Schedule.find({
      $or: [
        { vacationId: _id },
        ...(vacation.userId && vacation.relievingOfficerId
          ? [{ absentOfficerId: vacation.userId, officerId: vacation.relievingOfficerId }]
          : [])
      ]
    }).populate("siteId", "siteName");

    let reassignedSchedulesCount = 0;
    const relievingOfficerIdsToNotify = new Set();
    const cancelledShifts = [];
    const siteNamesSet = new Set();

    if ((isAccepted && hasRelievingOfficer) || candidateSchedules.length > 0) {
      const vacationStart = vacation.startDate ? moment.utc(vacation.startDate).startOf("day") : null;
      const vacationEnd = vacation.endDate ? moment.utc(vacation.endDate).endOf("day") : null;

      for (const schedule of candidateSchedules) {
        if (!schedule.vacationId || schedule.vacationId.toString() !== _id.toString()) {
          if (schedule.from && schedule.to && vacationStart && vacationEnd) {
            const schedFrom = moment.utc(schedule.from).startOf("day");
            const schedTo = moment.utc(schedule.to).endOf("day");
            if (schedFrom.isAfter(vacationEnd) || schedTo.isBefore(vacationStart)) {
              continue;
            }
          }
        }

        if (schedule.officerId && schedule.officerId.toString() !== vacation.userId?.toString()) {
          relievingOfficerIdsToNotify.add(schedule.officerId.toString());
        }

        const siteName = schedule.siteId?.siteName || "";
        if (siteName) siteNamesSet.add(siteName);

        if (Array.isArray(schedule.dates)) {
          for (const d of schedule.dates) {
            cancelledShifts.push({
              date: d.date,
              day: d.day,
              startDateTime: d.startDateTime,
              endDateTime: d.endDateTime,
              siteName: siteName,
            });
          }
        }

        schedule.officerId = vacation.userId;
        schedule.absentOfficerId = null;
        schedule.callOff = false;
        schedule.vacationId = null;
        await schedule.save();
        reassignedSchedulesCount++;

        if (schedule.siteId && vacation.userId) {
          const siteId = schedule.siteId._id || schedule.siteId;
          await Officer.findByIdAndUpdate(
            vacation.userId,
            { $addToSet: { assignSiteIds: siteId } }
          );
        }
      }
    }

    if (vacation.relievingOfficerId && vacation.relievingOfficerId.toString() !== vacation.userId?.toString()) {
      relievingOfficerIdsToNotify.add(vacation.relievingOfficerId.toString());
    }

    if (relievingOfficerIdsToNotify.size > 0) {
      try {
        const originalOfficer = vacation.userId
          ? await Officer.findById(vacation.userId).select("firstName lastName")
          : null;

        for (const relievingId of relievingOfficerIdsToNotify) {
          const relievingOfficer = await Officer.findById(relievingId).select("firstName lastName emailAddress");
          if (relievingOfficer && relievingOfficer.emailAddress) {
            await sendVacationCoverageCancelledEmail({
              relievingOfficer,
              originalOfficer,
              vacation,
              siteNames: Array.from(siteNamesSet),
              shifts: cancelledShifts,
            });
          }
        }
      } catch (notifyErr) {
        console.error("Error notifying relieving officer of cancelled shift coverage:", notifyErr);
      }
    }

    const deletedVacation = await Vacation.findByIdAndDelete(_id);

    return res.status(200).json({
      success: true,
      message: "Vacation deleted successfully.",
      data: deletedVacation,
      reassignedSchedulesCount,
    });
  } catch (error) {
    console.error("Error in deleteVacation:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};