import express from 'express';
import { getAdminDashboard, getOwnerDashboard } from '../controllers/dashboard.controller.js';
import { isAdmin, isAdminOrOwner } from '../middleware/role.middleware.js';
import { verifyToken } from '../middleware/auth.middleware.js';

const dashboardRouter = express.Router();

dashboardRouter.get('/dashboard/admin',verifyToken, isAdmin, getAdminDashboard);
dashboardRouter.get('/dashboard/owner/:id',verifyToken, isAdminOrOwner, getOwnerDashboard);

export default dashboardRouter;