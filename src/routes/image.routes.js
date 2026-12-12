import express from 'express';
import { verifyToken } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { addTreeImage } from '../controllers/Image.controller.js';
import { canManageFarm } from '../middleware/canManageFarm.middleware.js';

const treeImageRouter = express.Router();


treeImageRouter.post('/addtreeimage',verifyToken, upload.single('image'), canManageFarm(['FARMER', 'OWNER', 'ENGINEER']), addTreeImage);

export default treeImageRouter;
