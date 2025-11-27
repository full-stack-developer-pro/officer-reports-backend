let socketInstance = null;

module.exports = {
  init: (server) => {
    const SocketService = require("./socketService");
    socketInstance = new SocketService(server);
    return socketInstance;
  },

  getIO: () => {
    if (!socketInstance) throw new Error("Socket not initialized!");
    return socketInstance.getIO();
  },

  getInstance: () => {
    if (!socketInstance) throw new Error("Socket not initialized!");
    return socketInstance;
  }
};
