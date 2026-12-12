import express from 'express';
import { register, login, getallusers, updateuser , deleteuser, getAllUsersNoPagination} from '../controllers/auth.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';
import { isAdmin, isAdminOrOwner } from '../middleware/role.middleware.js';

const authRoutes = express.Router();

authRoutes.post('/login', login);
authRoutes.post('/register' ,verifyToken ,isAdmin, register);
authRoutes.get('/users',verifyToken, isAdminOrOwner, getallusers);
authRoutes.put('/update/:id', verifyToken, isAdmin, updateuser);
authRoutes.delete('/delete/:id',verifyToken, isAdmin, deleteuser);
authRoutes.get('/allusers',verifyToken, isAdminOrOwner, getAllUsersNoPagination);

export default authRoutes;

