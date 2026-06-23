const Notification = require('../models/Notification');

const createNotification = async (userId, message, link) => {
  try {
    const notification = await Notification.create({ userId, message, link });
    if (global.io) {
      global.io.to(userId.toString()).emit('new_notification', notification);
    }
  } catch (err) {
    console.error('Notification creation error:', err);
  }
};

module.exports = createNotification;
