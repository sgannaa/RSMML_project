let io = null;

function initSocket(server) {
  const { Server } = require('socket.io');
  io = new Server(server, { cors: { origin: '*' } });
  io.on('connection', () => {});
  return io;
}

function emitDataChange(payload) {
  if (io) io.emit('data:changed', payload);
}

module.exports = { initSocket, emitDataChange };
