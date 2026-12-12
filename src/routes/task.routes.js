import express from 'express';
import { addnewtask, updatetask, getMyTasks, getTasksByDate, getTasksByFarm, getTaskById, getMyOtherTasks, getMyCompletedTasks } from '../controllers/task.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';
import { isAdmin, isAdminOrOwner, isFarmer, isOwnerOrEngineer } from '../middleware/role.middleware.js';
import { canManageFarm } from '../middleware/canManageFarm.middleware.js';

const taskRouter = express.Router();


taskRouter.post('/addtask', verifyToken, canManageFarm(['ENGINEER', 'OWNER']), addnewtask);
taskRouter.put('/updatetask/:task_id', verifyToken, canManageFarm(['FARMER', 'OWNER', 'ENGINEER']), updatetask);
taskRouter.get('/getmytasks', verifyToken, getMyTasks);
taskRouter.get('/getmyothertasks', verifyToken, getMyOtherTasks);
taskRouter.get('/gettasksbydate/:date', verifyToken, getTasksByDate);
taskRouter.get('/gettasksbyfarm/:farm_id', verifyToken, canManageFarm(['OWNER', 'ENGINEER']), getTasksByFarm);
taskRouter.get('/gettaskbyId/:task_id', verifyToken, canManageFarm(['FARMER', 'OWNER', 'ENGINEER']), getTaskById);

taskRouter.get('/getMyCompletedTasks', verifyToken, getMyCompletedTasks);

export default taskRouter;