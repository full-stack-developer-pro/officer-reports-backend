const WorkOrder = require("../models/workOrderModel");

const createWorkOrder = async (req, res) => {
  try {
    const {
      serialNumber,
      jobNumber,
      organizationId,
      providerCompanyName,
      providerContactPhone,
      providerPayRate,
      providerContactName,
      providerContactEmail,
      providerAdditionalComments,
      clientCustomer,
      clientRequestNumber,
      clientAddress,
      clientCityStateZip,
      clientStoreLocationNumber,
      clientAdditionalComments,
      serviceStartDate,
      serviceEndDate,
      serviceType,
      servicePostLocation,
      serviceReason,
      servicePatrolVehicle,
      serviceNoOfficers,
      serviceUniform,
      serviceArmedUnarmed,
      serviceAdditionalComments,
      hoursMonday,
      hoursTuesday,
      hoursWednesday,
      hoursThursday,
      hoursFriday,
      hoursSaturday,
      hoursSunday,
      hoursAdditionalComments,
    } = req.body;

    const existingOrder = await WorkOrder.findOne({ serialNumber });
    if (existingOrder) {
      return res.status(400).json({
        success: false,
        message: "Work Order with this serial number already exists.",
        data: null,
      });
    }

    const workOrder = await WorkOrder.create({
      serialNumber,
      jobNumber,
      organizationId,
      providerCompanyName,
      providerContactPhone,
      providerPayRate,
      providerContactName,
      providerContactEmail,
      providerAdditionalComments,
      clientCustomer,
      clientRequestNumber,
      clientAddress,
      clientCityStateZip,
      clientStoreLocationNumber,
      clientAdditionalComments,
      serviceStartDate,
      serviceEndDate,
      serviceType,
      servicePostLocation,
      serviceReason,
      servicePatrolVehicle,
      serviceNoOfficers,
      serviceUniform,
      serviceArmedUnarmed,
      serviceAdditionalComments,
      hoursMonday,
      hoursTuesday,
      hoursWednesday,
      hoursThursday,
      hoursFriday,
      hoursSaturday,
      hoursSunday,
      hoursAdditionalComments,
    });

    return res.status(201).json({
      success: true,
      message: "Work Order created successfully.",
      data: workOrder,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

const getWorkOrderBySerial = async (req, res) => {
  try {
    const { serialNumber } = req.params;

    const workOrder = await WorkOrder.findOne({ serialNumber });

    if (!workOrder) {
      return res
        .status(404)
        .json({ success: false, message: "Work Order not found.", data: null });
    }

    return res
      .status(200)
      .json({ success: true, message: "Work Order found.", data: workOrder });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

const getWorkOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const workOrder = await WorkOrder.findById(id);

    if (!workOrder) {
      return res
        .status(404)
        .json({ success: false, message: "Work Order not found.", data: null });
    }

    return res.status(200).json({
      success: true,
      message: "Work Order retrieved successfully.",
      data: workOrder,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

const getAllWorkOrders = async (req, res) => {
  try {
    const workOrders = await WorkOrder.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Work Orders retrieved successfully.",
      data: workOrders,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

const updateWorkOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      serialNumber,
      jobNumber,
      organizationId,
      providerCompanyName,
      providerContactPhone,
      providerPayRate,
      providerContactName,
      providerContactEmail,
      providerAdditionalComments,
      clientCustomer,
      clientRequestNumber,
      clientAddress,
      clientCityStateZip,
      clientStoreLocationNumber,
      clientAdditionalComments,
      serviceStartDate,
      serviceEndDate,
      serviceType,
      servicePostLocation,
      serviceReason,
      servicePatrolVehicle,
      serviceNoOfficers,
      serviceUniform,
      serviceArmedUnarmed,
      serviceAdditionalComments,
      hoursMonday,
      hoursTuesday,
      hoursWednesday,
      hoursThursday,
      hoursFriday,
      hoursSaturday,
      hoursSunday,
      hoursAdditionalComments,
    } = req.body;

    if (serialNumber) {
      const existingOrder = await WorkOrder.findOne({ serialNumber });
      if (existingOrder && existingOrder._id.toString() !== id) {
        return res.status(400).json({
          success: false,
          message: "Work Order with this serial number already exists.",
          data: null,
        });
      }
    }

    const workOrder = await WorkOrder.findByIdAndUpdate(
      id,
      {
        serialNumber,
        jobNumber,
        organizationId,
        providerCompanyName,
        providerContactPhone,
        providerPayRate,
        providerContactName,
        providerContactEmail,
        providerAdditionalComments,
        clientCustomer,
        clientRequestNumber,
        clientAddress,
        clientCityStateZip,
        clientStoreLocationNumber,
        clientAdditionalComments,
        serviceStartDate,
        serviceEndDate,
        serviceType,
        servicePostLocation,
        serviceReason,
        servicePatrolVehicle,
        serviceNoOfficers,
        serviceUniform,
        serviceArmedUnarmed,
        serviceAdditionalComments,
        hoursMonday,
        hoursTuesday,
        hoursWednesday,
        hoursThursday,
        hoursFriday,
        hoursSaturday,
        hoursSunday,
        hoursAdditionalComments,
      },
      { new: true },
    );

    if (!workOrder) {
      return res
        .status(404)
        .json({ success: false, message: "Work Order not found.", data: null });
    }

    return res.status(200).json({
      success: true,
      message: "Work Order updated successfully.",
      data: workOrder,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

const deleteWorkOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const workOrder = await WorkOrder.findByIdAndDelete(id);

    if (!workOrder) {
      return res
        .status(404)
        .json({ success: false, message: "Work Order not found.", data: null });
    }

    return res.status(200).json({
      success: true,
      message: "Work Order deleted successfully.",
      data: workOrder,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

const getWorkOrderByOrganizationId = async (req, res) => {
  try {
    const { organizationId } = req.params;

    const workOrders = await WorkOrder.find({ organizationId }).sort({
      createdAt: -1,
    });

    if (!workOrders || workOrders.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "No Work Orders found.", data: [] });
    }

    return res
      .status(200)
      .json({ success: true, message: "Work Orders found.", data: workOrders });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error.", data: null });
  }
};

const getAllWorkOrderStatuses = async (req, res) => {
  try {
    // Return a map of { organizationId: { _id, serialNumber ... } }
    // Fetch only necessary fields to be lightweight
    const workOrders = await WorkOrder.find(
      {},
      "organizationId serialNumber _id createdAt updatedAt",
    );

    const statusMap = {};
    workOrders.forEach((wo) => {
      if (wo.organizationId) {
        statusMap[wo.organizationId] = wo;
      }
    });

    return res.status(200).json({
      success: true,
      data: statusMap,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Server Error", data: null });
  }
};

module.exports = {
  createWorkOrder,
  getWorkOrderBySerial,
  getWorkOrderById,
  getAllWorkOrders,
  updateWorkOrder,
  deleteWorkOrder,
  getWorkOrderByOrganizationId,
  getAllWorkOrderStatuses,
};
