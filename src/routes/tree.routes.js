import express from 'express';
import { addNewTree, updateTree, getTreeById, getTreesByFarm, deleteTree, getTreeHistory } from '../controllers/tree.controller.js';
import { isAdmin, isAdminOrOwner, isOwner } from '../middleware/role.middleware.js';
import { verifyToken } from '../middleware/auth.middleware.js';
import { canManageFarm } from '../middleware/canManageFarm.middleware.js';
import { upload } from '../middleware/upload.middleware.js';


const treeRouter = express.Router();

treeRouter.post('/addtree', verifyToken ,upload.single('image'), canManageFarm(['OWNER', 'ENGINEER']), addNewTree);
treeRouter.get('/gettreesbyfarm/:farm_id', verifyToken, canManageFarm(['OWNER', 'ENGINEER', 'FARMER']), getTreesByFarm);
treeRouter.get('/gettreebyid/:tree_id', verifyToken, canManageFarm(['OWNER', 'ENGINEER', 'FARMER']), getTreeById);
treeRouter.put('/updatetree/:tree_id', verifyToken, upload.single('image'), canManageFarm(['OWNER', 'ENGINEER']), updateTree);
treeRouter.delete('/deletetree/:tree_id', verifyToken, canManageFarm(['OWNER']), deleteTree);
treeRouter.get('/:tree_id/history', verifyToken, canManageFarm(['OWNER', 'ENGINEER']), getTreeHistory);


export default treeRouter;