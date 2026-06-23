const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id;

    const conversations = await Conversation.find({ participants: userId })
      .populate('participants', 'fullName email profilePicture branch year')
      .populate({
        path: 'lastMessage',
        select: 'content sender receiver createdAt isRead'
      })
      .sort({ updatedAt: -1 });

    const conversationsWithUnread = await Promise.all(
      conversations.map(async (convo) => {
        const unreadCount = await Message.countDocuments({
          conversationId: convo._id,
          receiver: userId,
          isRead: false
        });

        const convoObj = convo.toObject();
        convoObj.unreadCount = unreadCount;
        return convoObj;
      })
    );

    return res.status(200).json(conversationsWithUnread);
  } catch (error) {
    console.error('getConversations error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user.id
    });

    if (!conversation) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this conversation'
      });
    }

    const messages = await Message.find({ conversationId })
      .sort({ createdAt: 1 });

    return res.status(200).json(messages);
  } catch (error) {
    console.error('getMessages error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

exports.getOrCreateConversation = async (req, res) => {
  try {
    const user1Id = req.user.id;
    const { userId: user2Id } = req.body;

    if (!user2Id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required to start a conversation'
      });
    }

    if (user1Id === user2Id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot start a conversation with yourself'
      });
    }

    const otherUser = await User.findOne({ _id: user2Id, isActive: true });
    if (!otherUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found or is deactivated'
      });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [user1Id, user2Id], $size: 2 }
    })
      .populate('participants', 'fullName email profilePicture branch year')
      .populate('lastMessage');

    if (!conversation) {
      conversation = new Conversation({
        participants: [user1Id, user2Id]
      });
      await conversation.save();

      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'fullName email profilePicture branch year');
    }

    return res.status(200).json(conversation);
  } catch (error) {
    console.error('getOrCreateConversation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await Message.countDocuments({
      receiver: userId,
      isRead: false
    });
    return res.status(200).json({ count });
  } catch (error) {
    console.error('getUnreadCount error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    await Message.updateMany(
      { conversationId, receiver: userId, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({ success: true, message: 'Messages marked as read' });
  } catch (error) {
    console.error('markAsRead error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
};
