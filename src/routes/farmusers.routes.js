import express from 'express';
import { addUserToFarm, updateUserRole, removeUserFromFarm, getFarmUsers,getFarmersByFarmId } from '../controllers/farmusers.controller.js';
import { canManageFarm } from '../middleware/canManageFarm.middleware.js';
import { verifyToken } from '../middleware/auth.middleware.js';
import { isAdminOrOwnerOrEngineer } from '../middleware/role.middleware.js';

const farmUsersRouter = express.Router()

farmUsersRouter.post('/adduser/:id', verifyToken, canManageFarm(['OWNER']), addUserToFarm);
farmUsersRouter.put('/updaterole', verifyToken, canManageFarm(['OWNER']), updateUserRole);
farmUsersRouter.delete('/removeuser/:farm_id/:user_id', verifyToken, canManageFarm(['OWNER']), removeUserFromFarm);
farmUsersRouter.get('/getfarmusers', verifyToken, getFarmUsers);
farmUsersRouter.get('/farmers/:farm_id', verifyToken, isAdminOrOwnerOrEngineer, canManageFarm(['OWNER', 'ENGINEER']), getFarmersByFarmId);

export default farmUsersRouter;