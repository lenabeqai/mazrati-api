import express from "express";
import { addNewFarm, getFarmById, getAllFarms, deleteFarm, updateFarm } from "../controllers/farm.controller.js";
import { isAdmin, isOwner, isAdminOrOwner, isAdminOrOwnerOrEngineer } from "../middleware/role.middleware.js";
import { verifyToken } from "../middleware/auth.middleware.js";

const farmRouter = express.Router();

farmRouter.post('/newfarm',verifyToken, isAdmin, addNewFarm);
farmRouter.put('/updatefarm/:id', verifyToken,isAdminOrOwner, updateFarm);
farmRouter.get('/getallfarms',verifyToken, isAdminOrOwnerOrEngineer, getAllFarms);
farmRouter.delete('/deletefarm/:id', verifyToken, isAdminOrOwner, deleteFarm);
farmRouter.get('/getfarm/:id', verifyToken, isAdminOrOwner, getFarmById);


    export default farmRouter;