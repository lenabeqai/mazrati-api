import JWT from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config

export const verifyToken = (req, res, next) => {

    const auth_header = req.headers.authorization;

       if (!auth_header)
       {
         return res.status(401).json({message:'No Token Provided, Access Denied'});
       }

       const token = auth_header.split(' ')[1];

       try
       {
         req.user  = JWT.verify(token, process.env.JWT_SECRET);
         //req.user = decoded
         next();
       }
       catch(err)
       {
         res.status(401).json({message:'Expired or Invalid Token!'});
       }
}