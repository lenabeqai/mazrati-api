import {pool} from '../config/db.js';

//import pool from '../config/db.js';

import { newNotification } from './notification.helper.js';
import { updatetask } from './task.controller.js';

export const addTreeImage = async(req, res) => {

   const {tree_id, task_id, note, client_request_id} = req.body;
  const needs_check = req.body.needs_check === 'true';
  
   const added_by = req.user.id;

   try{
      
      //const imageUrl = `/uploads/treeimages/${req.file.filename}`;
     console.log('FILE:', needs_check);

     if (!req.file) {
  return res.status(400).json({ message: 'No file uploaded' });
}

 // Check duplicate offline submission

const existing = await pool.query(
  `SELECT id
   FROM tree_images
   WHERE client_request_id = $1`,
  [client_request_id]
);

if (existing.rows.length > 0) {

  return res.status(200).json({
    message: 'Already synchronized',
    id: existing.rows[0].id
  });

}
     
           const imageUrl = `/uploads/treeimages/${req.file.filename}`;

      const result = await pool.query(
        `INSERT INTO tree_images (tree_id, task_id, image_url, note, added_by, client_request_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`
        ,[tree_id, task_id, imageUrl, note, added_by, client_request_id || null]
      );

     
        const updatetaskresult = await pool.query(
            `UPDATE tasks SET note = $1, status = $2, needs_check = $3 WHERE id = $4 RETURNING * `,
            [note || null, 'Completed', needs_check, task_id]
         );

      // Get farm_id
    const farmdata = await pool.query(
      `SELECT farm_id FROM trees WHERE id = $1`,
      [tree_id]
    );
    const farm_id = farmdata.rows[0].farm_id;

    // Get OWNER + ENGINEER
    const users = await pool.query(
      `SELECT user_id FROM farm_users 
       WHERE farm_id = $1 AND role IN ('OWNER', 'ENGINEER')`,
      [farm_id]
    );

    // Send notifications
    for (const u of users.rows) {
      await newNotification(
        u.user_id,
        `${task_id},${farm_id}_Task Completed`,
        'A task has been completed by a farmer.'
      );
    }
     
     const treedata = await pool.query(
  `SELECT farm_id, code FROM trees WHERE id = $1`,
  [tree_id]
);

const treeCode = treedata.rows[0].code;
     

      if (needs_check) {
      
          // Send notifications
    for (const u of users.rows) {
     await newNotification(
          u.user_id,
          `${task_id},${farm_id}_tree Needs Check`,
          treeCode,
        );
    }
      
      
      }

      res.status(201).json(result.rows[0]);
   }
   catch(err)
   {
     res.status(500).json({message:'Failed to add image'});
   }


}