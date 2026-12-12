import {pool} from '../config/db.js';

//import pool from '../config/db.js';

import { newNotification } from './notification.helper.js';

export const addnewtask = async(req, res) => {

    const{tree_ids, farmer_id, task_date, task_type, trees_cods } = req.body;
    const assigned_by = req.user.id;


    try
    {

      let insertedTasks = [];


    if(task_type === 'check')
    {

    for (const tree_id of tree_ids) {

        const result = await pool.query(
        `INSERT INTO tasks (tree_id, farmer_id, task_date, assigned_by, status, task_type) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`
        , [tree_id, farmer_id, task_date, assigned_by, 'Pending', task_type]
    );

     insertedTasks.push(result.rows[0]);
      
    
    const farmdata = await pool.query(
      `SELECT farm_id FROM trees WHERE id = $1`,
      [tree_id]
    );

    const farm_id = farmdata.rows[0].farm_id;

    const farmers = await pool.query(
      `SELECT user_id FROM farm_users WHERE farm_id = $1 AND role = 'FARMER'`,
      [farm_id]
    );

    //Send notifications
    for (const f of farmers.rows) {
      await newNotification(
        f.user_id,
        'New Task Assigned',
        'A new task was added to you'
      );
    }
  }
}
else
{
  insertedTasks=[];

    const result = await pool.query(
        `INSERT INTO tasks (tree_id, farmer_id, task_date, assigned_by, status, task_type, trees_ids, trees_codes) VALUES ($1, $2, $3, $4, $5, $6, $7,$8) RETURNING *`
        , [tree_ids[0], farmer_id, task_date, assigned_by, 'Pending', task_type,tree_ids, trees_cods]
    );

    insertedTasks = result.rows[0];

    const farmdata = await pool.query(
      `SELECT farm_id FROM trees WHERE id = $1`,
      [tree_ids[0]]
    );

    const farm_id = farmdata.rows[0].farm_id;

    const farmers = await pool.query(
      `SELECT user_id FROM farm_users WHERE farm_id = $1 AND role = 'FARMER'`,
      [farm_id]
    );

    //Send notifications
    for (const f of farmers.rows) {
      await newNotification(
        f.user_id,
        'New Task Assigned',
        'A new task was added to you'
      );
    }
  }

          res.status(201).json({
      message: "Tasks created successfully",
      count: insertedTasks.length,
      tasks: insertedTasks
    });

    }
          
    catch(err)
    {
       res.status(500).json({message:'falied to add tasks'});
    }

}


export const updatetask = async(req, res) => {

    const { note, status} = req.body;
    const { task_id } = req.params;

    try
    {
         const result = await pool.query(
            `UPDATE tasks SET note = $1, status = $2 WHERE id = $3 RETURNING * `,
            [note || null, status, task_id]
         );

    const farmdata = await pool.query(
      `SELECT t.farm_id 
       FROM tasks tk
       JOIN trees t ON tk.tree_id = t.id
       WHERE tk.id = $1`,
      [task_id]
    );

    const farm_id = farmdata.rows[0].farm_id;

    // Get OWNER + ENGINEER
    const users = await pool.query(
      `SELECT user_id FROM farm_users 
       WHERE farm_id = $1 AND role IN ('OWNER', 'ENGINEER')`,
      [farm_id]
    );

    for (const u of users.rows) {
      await newNotification(
        u.user_id,
        `${task_id},${farm_id}_Task Completed`,
        'A task has been completed by a farmer.'
      );
    }


         res.json("task updated successfully");

    }

    catch(err)
    {
         res.status(500).json({ message: 'Failed to Update task' });
    }
}


export const getMyTasks = async(req, res) => {
    const farmer_id = req.user.id;
        const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    try
    {
        const result = await pool.query(
            `SELECT t.*, tr.code AS code, u.name AS assignedBy_Name
             FROM tasks t JOIN trees tr ON t.tree_id = tr.id
             JOIN users u ON t.assigned_by = u.id
             WHERE t.farmer_id = $1 AND t.task_type='check' AND t.status='Pending' ORDER BY t.task_date DESC LIMIT $2 OFFSET $3`,
            [farmer_id, limit, offset]
        );

       const countQuery = `
      SELECT COUNT(*) 
      FROM tasks t JOIN trees tr ON t.tree_id = tr.id
          JOIN users u ON t.assigned_by = u.id
        WHERE t.farmer_id = $1 AND t.task_type='check' AND t.status='Pending'`;

     const totalcount = await pool.query(countQuery, [farmer_id])

     const total = parseInt(totalcount.rows[0].count);

    res.json({
      data: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit)
    });

    }

    catch(err)
    {
        res.status(500).json({message:'failed to fetch tasks'});
    }
}

/////////////new////////////////////////

export const getMyCompletedTasks = async(req, res) => {
    const farmer_id = req.user.id;
        const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    try
    {
        const result = await pool.query(
            `SELECT t.*, tr.code AS code, u.name AS assignedBy_Name
             FROM tasks t JOIN trees tr ON t.tree_id = tr.id
             JOIN users u ON t.assigned_by = u.id
             WHERE t.farmer_id = $1 AND t.status='Completed' ORDER BY t.task_date DESC LIMIT $2 OFFSET $3`,
            [farmer_id, limit, offset]
        );

       const countQuery = `
      SELECT COUNT(*) 
      FROM tasks t JOIN trees tr ON t.tree_id = tr.id
          JOIN users u ON t.assigned_by = u.id
        WHERE t.farmer_id = $1 AND t.status='Completed'`;

     const totalcount = await pool.query(countQuery, [farmer_id])

     const total = parseInt(totalcount.rows[0].count);

    res.json({
      data: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit)
    });

    }

    catch(err)
    {
        res.status(500).json({message:'failed to fetch tasks'});
    }
}



////////////new////////////////////////
export const getMyOtherTasks = async(req, res) => {
    const farmer_id = req.user.id;
        const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    try
    {
        const result = await pool.query(
            `SELECT t.*, tr.code AS code, u.name AS assignedBy_Name
             FROM tasks t JOIN trees tr ON t.tree_id = tr.id
             JOIN users u ON t.assigned_by = u.id
             WHERE t.farmer_id = $1 AND t.task_type <>$4 AND t.status='Pending' ORDER BY t.task_date DESC LIMIT $2 OFFSET $3`,
            [farmer_id, limit, offset,'check']
        );

       const countQuery = `
      SELECT COUNT(*) 
      FROM tasks t JOIN trees tr ON t.tree_id = tr.id
          JOIN users u ON t.assigned_by = u.id
        WHERE t.farmer_id = $1 AND t.task_type <>'check' AND t.status='Pending'`;

     const totalcount = await pool.query(countQuery, [farmer_id])

     const total = parseInt(totalcount.rows[0].count);

    res.json({
      data: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit)
    });

    }

    catch(err)
    {
        res.status(500).json({message:'failed to fetch tasks'});
    }
}


export const getTasksByDate = async (req, res) => {
  const { date } = req.params;

  try {
    const result = await pool.query(
      `SELECT t.*, u.name AS farmer_name, tr.code AS tree_code
       FROM tasks t
       JOIN users u ON t.farmer_id = u.id
       JOIN trees tr ON t.tree_id = tr.id
       WHERE t.task_date = $1
       ORDER BY t.task_date DESC`,
      [date]
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch tasks' });
  }
};

export const getTaskById = async (req, res) => {
  const { task_id } = req.params;

  try {
    const tasktype = await pool.query(`SELECT task_type FROM tasks WHERE id=$1`, [task_id]);

    if(tasktype.rows[0].task_type === 'check')
    {
     
    const result = await pool.query(
      `SELECT t.*, u.name AS farmer_name, tr.code AS tree_code, ti.image_url AS imageUrl
       FROM tasks t
       JOIN users u ON t.farmer_id = u.id
       JOIN trees tr ON t.tree_id = tr.id
       JOIN tree_images ti ON t.id = ti.task_id
       WHERE t.id = $1
       ORDER BY t.id ASC`,
      [task_id]
    );

      res.json(result.rows[0]);
      //console.log(result.rows)
  }
  else{

    const result = await pool.query(
      `SELECT t.*, u.name AS farmer_name
       FROM tasks t
       JOIN users u ON t.farmer_id = u.id
       WHERE t.id = $1
       ORDER BY t.id ASC`,
      [task_id]
    );

      res.json(result.rows[0]);
  }

  
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch task'});
  }
};

export const getTasksByFarm = async (req, res) => {
  const { farm_id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

  try {
    const result = await pool.query(
      `SELECT t.*, u.name AS farmer_name, tr.code AS tree_code
       FROM tasks t
       JOIN users u ON t.farmer_id = u.id
       JOIN trees tr ON t.tree_id = tr.id
       WHERE tr.farm_id = $1
       ORDER BY t.task_date DESC LIMIT $2 OFFSET $3`,
      [farm_id, limit, offset]
    );

    const countQuery = `
      SELECT COUNT(*) 
      FROM tasks t
       JOIN users u ON t.farmer_id = u.id
       JOIN trees tr ON t.tree_id = tr.id
       WHERE tr.farm_id = $1
    `;

     const totalcount = await pool.query(countQuery, [farm_id])

     const total = parseInt(totalcount.rows[0].count);

    res.json({
      data: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit)
    });


    //res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch tasks'});
  }
};