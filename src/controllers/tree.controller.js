import {pool} from '../config/db.js';
//import pool from '../config/db.js';

export const addNewTree = async(req, res) => {

    const {farm_id, code, treestatus, owner_notes, planted_at } = req.body;

      if (!farm_id || !code) {
    return res.status(400).json({ message: 'farm_id and code are required' });
  }

    try
    {
      
          const imageUrl = req.file ? `/uploads/treeimages/${req.file.filename}`: null;
      
        const result = await pool.query(
            `INSERT INTO trees (farm_id, code, treestatus, owner_notes, planted_at, image_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
             [farm_id, code, treestatus,owner_notes,planted_at, imageUrl]);

             res.status(201).json(result.rows[0]);
    }

    catch(err){
   
        res.status(500).json({message: 'Tree Create Failed! '});
        }

}


export const getTreesByFarm = async(req, res) => {

    const{farm_id} = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

     try
     {
        const result = await pool.query(
            `SELECT id, code, treestatus, owner_notes, planted_at, image_url FROM trees
             WHERE farm_id = $1 LIMIT $2 OFFSET $3`, [farm_id, limit, offset]);


            const countQuery = `
      SELECT COUNT(*) 
      FROM trees
             WHERE farm_id = $1
    `;

     const totalcount = await pool.query(countQuery, [farm_id])

     const total = parseInt(totalcount.rows[0].count);

    res.json({
      data: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit)
    });

        } 
     catch (err) {

        res.status(500).json({ message: 'Failed to fetch trees'});
     }
     
}

export const getTreeById = async(req, res) => {
    const {tree_id} = req.params;

    try
    {
        const result = await pool.query(`SELECT * FROM trees WHERE id = $1`, [tree_id]);

     if (result.rows.length === 0) {
        return res.status(404).json({ message: 'Tree not found' });
     }

        res.json(result.rows[0]);
    }

    catch(err)
    {
         res.status(500).json({message:'failed to fitch tree'})
    }
}

export const updateTree = async(req, res) => {
  
   // console.log('updateTree body:', req.body);
  //console.log('updateTree file:', req.file);
 // console.log('updateTree params:', req.params);
   const {tree_id} = req.params;
   const {code, planted_at, treestatus, owner_notes} = req.body;

  
   try
   {
        const imageUrl = req.file ? `/uploads/treeimages/${req.file.filename}`: null;

     const result = await pool.query(
        `UPDATE trees 
        SET code =$1,
        treestatus = $2,
        owner_notes = $3,
        planted_at = $4,
        image_url = COALESCE($6, image_url)
        WHERE id = $5 RETURNING *`, [code, treestatus, owner_notes, planted_at, tree_id, imageUrl]);

     if (result.rows.length === 0) {
        return res.status(404).json({ message: 'Tree not found from api' });
      }
        res.json(result.rows[0]);
   }
   catch(err)
   {
       res.status(500).json({ message: 'Failed to update tree' });
   }
}

export const deleteTree = async(req, res) => {

    const {tree_id} = req.params;

    try
    {
        const result = await pool.query(`DELETE FROM trees WHERE id = $1 RETURNING *`, [tree_id]);

     if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Tree not found' });
     }

        res.json("Tree deleted successfully")
    }
    catch(err)
    {
        res.status(500).json({message:"tree deletion failed"});
    }
}

export const getTreeHistory = async (req, res) => {
  const { tree_id } = req.params;

  try {
    // get tree details
    const treeResult = await pool.query(
      `SELECT t.*, f.name AS farmName
       FROM trees t
       JOIN farms f ON f.id = t.farm_id
       WHERE t.id = $1`,
      [tree_id]
    );

    if (treeResult.rows.length === 0) {
      return res.status(404).json({ message: 'Tree not found' });
    }

    // get all tasks with images and farmer info
    const tasksResult = await pool.query(
      `SELECT 
         tk.id, tk.task_date, tk.note, tk.status,tk.task_type,
         u.name AS farmerName,
         ab.name AS assignedByName,
         JSON_AGG(
           JSON_BUILD_OBJECT(
             'id', ti.id,
             'image_url', ti.image_url,
             'note', ti.note,
             'added_by', ub.name
           )
         ) FILTER (WHERE ti.id IS NOT NULL) AS images
       FROM tasks tk
       LEFT JOIN users u ON u.id = tk.farmer_id
       LEFT JOIN users ab ON ab.id = tk.assigned_by
       LEFT JOIN tree_images ti ON ti.task_id = tk.id
       LEFT JOIN users ub ON ub.id = ti.added_by
       WHERE tk.tree_id = $1 OR tk.trees_ids @> ARRAY[$1::int]
       GROUP BY tk.id, u.name, ab.name
       ORDER BY tk.task_date DESC`,
      [tree_id]
    );

    return res.json({
      tree: treeResult.rows[0],
      history: tasksResult.rows
    });

  } catch (err) {
    return res.status(500).json({ message: 'failed to get tree history' });
  }
}