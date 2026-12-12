
import dotenv from 'dotenv';

dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';

import { startDailyTaskJob } from './jobs/DailyTask.jop.js';

import authRoutes from './routes/auth.routes.js';
import farmRoutes from './routes/farm.routes.js';
import treeRouter from './routes/tree.routes.js';
import taskRouter from './routes/task.routes.js';
import treeImageRouter from './routes/image.routes.js';
import farmUsersRouter from './routes/farmusers.routes.js';
import notificationRouter from './routes/notification.routes.js';
import dashboardRouter from './routes/dashboard.routes.js';


const app = express();


const allowedOrigins = [
  'http://localhost:4200',
  ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : []),
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      const err = new Error('Not allowed by CORS');
      err.status = 403;
      callback(err);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));



app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/farms', farmRoutes);
app.use('/api/tree', treeRouter);
app.use('/api/task', taskRouter);
app.use('/api/farmusers', farmUsersRouter);
app.use('/api/notifications', notificationRouter);

//const uploadPath = path.resolve('uploads');

app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
//app.use('/uploads', express.static('/home/farmtrackers-api/htdocs/api.farmtrackers.net/uploads/treeimages'));

//console.log('Upload path:', uploadPath);

app.use('/api/images', treeImageRouter);
app.use('/api', dashboardRouter);

app.get('/', (req, res) => {
  res.send('Farm API is running');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  
  console.log(`Server running on port ${PORT}`)

    
   //startDailyTaskJob();
});


