import express from 'express';
import { getMyNotifications, markAsRead, getUnreadCount, markAllAsRead } from '../controllers/notification.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';

const notificationRouter = express.Router();

notificationRouter.get('/mynotifications', verifyToken, getMyNotifications);
notificationRouter.patch('/:id/read', verifyToken, markAsRead);
notificationRouter.get('/unread-count', verifyToken, getUnreadCount);
notificationRouter.patch('/mark-all-read', verifyToken, markAllAsRead);

export default notificationRouter;