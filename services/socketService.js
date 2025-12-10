const socketIO = require('socket.io');
const ClockInOut = require('../models/clockInOutModel');
const Chat = require('../models/chatModel');

class SocketService {
  constructor(server) {
    this.io = socketIO(server, {
      cors: {
        origin: [
          "https://officer-panel.vercel.app",
          "https://officer-apps.vercel.app",
          "http://localhost:8000"
        ],
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
      }
    });

    this.activeOfficers = new Map();
    this.setupSocketEvents();
  }

  setupSocketEvents() {
    this.io.on('connection', (socket) => {
      //console.log('User connected:', socket.id);

      socket.on('admin-join', (adminId) => {
        socket.join('admin-room');
        //console.log(`Admin ${adminId} joined admin room`);

        this.sendActiveOfficersToAdmin();
      });

      socket.on('officer-join', async (officerId) => {
        try {
          const activeShift = await ClockInOut.findOne({
            userId: officerId,
            isComplete: false
          }).populate('userId').populate('clientSiteId');

          if (activeShift) {
            socket.join(`officer-${officerId}`);
            this.activeOfficers.set(officerId, socket.id);

            this.io.to('admin-room').emit('officer-clocked-in-live', {
              officerId,
              officerName: activeShift.userId.name,
              siteName: activeShift.clientSiteId.siteName,
              clockInTime: activeShift.inDate,
              location: {
                latitude: activeShift.latitude,
                longitude: activeShift.longitude
              },
              socketId: socket.id
            });
          }
        } catch (error) {
          console.error('Error in officer-join:', error);
        }
      });

      socket.on('update-location', async (data) => {
        try {
          await ClockInOut.findOneAndUpdate(
            { userId: data.officerId, isComplete: false },
            {
              latitude: data.latitude,
              longitude: data.longitude
            }
          );
          this.io.to('admin-room').emit('officer-location-updated', data);
        } catch (error) {
          console.error('Error updating location:', error);
        }
      });

      //chat events
      socket.on("officer-send-message", async (data) => {
        const { officerId, adminId, message } = data;

        const payload = {
          from: officerId,
          to: adminId,
          message,
        };

        await Chat.create(payload);

        this.io.to("admin-room").emit("receive-officer-message", payload);
      });

      socket.on("admin-send-message", async (data) => {
        const { officerId, adminId, message } = data;

        const payload = {
          from: adminId,
          to: officerId,
          message,
        };

        await Chat.create(payload);

        const officerSocketId = this.activeOfficers.get(officerId);

        if (officerSocketId) {
          this.io.to(officerSocketId).emit("receive-admin-message", payload);
        }

        socket.emit("admin-message-sent", payload);
      });

      // socket.on("admin-send-message", async (data) => {
      //   const { officerId, adminId, message } = data;

      //   const officerSocketId = this.activeOfficers.get(officerId);
      //   if (officerSocketId) {
      //     const payload = {
      //       from: adminId,
      //       to: officerId,
      //       message,
      //     };

      //     await Chat.create(payload);

      //     this.io.to(officerSocketId).emit("receive-admin-message", payload);
      //   }
      // });

      socket.on('disconnect', () => {
        this.handleOfficerDisconnect(socket.id);
      });
    });
  }

  handleOfficerDisconnect(socketId) {
    for (const [officerId, oSocketId] of this.activeOfficers.entries()) {
      if (oSocketId === socketId) {
        this.activeOfficers.delete(officerId);
        this.io.to('admin-room').emit('officer-disconnected', { officerId });
        console.log(`Officer ${officerId} disconnected`);
        break;
      }
    }
  }

  async sendActiveOfficersToAdmin() {
    try {
      const activeShifts = await ClockInOut.find({
        isComplete: false
      })
        .populate('userId', 'firstName')
        .populate('clientSiteId', 'siteName geofenceCenter');

      const activeOfficersData = activeShifts.map(shift => ({
        officerId: shift.userId._id,
        officerName: shift.userId.firstName,
        siteName: shift.clientSiteId.siteName,
        siteLocation: shift.clientSiteId.geofenceCenter,
        clockInTime: shift.inDate,
        currentLocation: {
          latitude: shift.latitude,
          longitude: shift.longitude
        },
      }));

      this.io.to('admin-room').emit('active-officers-list', activeOfficersData);
    } catch (error) {
      console.error('Error sending active officers:', error);
    }
  }

  async notifyOfficerClockOut(officerId) {
    this.activeOfficers.delete(officerId);
    this.io.to('admin-room').emit('officer-clocked-out-live', { officerId });
  }

  getIO() {
    return this.io;
  }
}

module.exports = SocketService;