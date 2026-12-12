import {pool} from '../config/db.js';
//import pool from '../config/db.js';

export const addNewFarm = async(req, res) => {
 
    const {FarmName, ownerId} = req.body;

    try {

        const result = await pool.query(
            `Insert Into farms (name, owner_id) VALUES ($1, $2) RETURNING *`, [FarmName, ownerId]
        );

        await pool.query(`INSERT INTO farm_users (farm_id, user_id, role) VALUES
            ($1, $2, 'OWNER')`, [result.rows[0].id, ownerId]);

             res.status(201).json(result.rows[0]);

    }
    catch(err)
    {
          res.status(500).json({message:'failed to add farm'});
    }
};

export const getAllFarms = async(req, res) => {
 
     let result;

     try{
        if (req.user.role === "ADMIN"){
            result = await pool.query(`SELECT f.id, f.name, f.owner_id, u.name AS username FROM farms f join users u on f.owner_id = u.id`);
        }
        else 

         /*   if (req.user.role === "OWNER" || req.user.role === "ENGINEER")
        {
            result = await pool.query(`SELECT f.id, f.name, f.owner_id, u.name AS username FROM farms f join users u on f.owner_id = u.id WHERE f.owner_id = $1`, [req.user.id]);
        }
*/
            if (req.user.role === "OWNER") {
 
  result = await pool.query(
    `SELECT f.id, f.name, f.owner_id, u.name AS username 
     FROM farms f 
     JOIN users u ON f.owner_id = u.id 
     WHERE f.owner_id = $1`,
    [req.user.id]
  );
} else if (req.user.role === "ENGINEER") {

  result = await pool.query(
    `SELECT f.id, f.name, f.owner_id, u.name AS username 
     FROM farms f 
     JOIN users u ON f.owner_id = u.id 
     JOIN farm_users fu ON fu.farm_id = f.id 
     WHERE fu.user_id = $1 AND fu.role = 'ENGINEER'`,
    [req.user.id]
  );
}

        res.json(result.rows);
     }
     catch(err){
        res.status(500).json({message:'failed'})
     }
};

export const getFarmById = async(req, res) => {
    const {id} = req.params;

    try
    {
        const result = await pool.query
        (`SELECT f.id, f.name, u.name AS ownerName
             FROM farms f join users u on f.owner_id = u.id WHERE f.id = $1`,[id])
            
    if(result.rows.length === 0)
            return res.status(404).json({message: "Farm Not Found"});

    /*if (req.user.role === 'OWNER' && result.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Access forbidden' });
    }*/

    res.json(result.rows[0]);

    }
    catch(err)
    {
       res.status(500).json({message:'falied'});
    }
};

export const updateFarm = async(req, res) => {

     const {id} = req.params;
     const {name} = req.body;

     try{

         const result = await pool.query(`SELECT * FROM farms WHERE id = $1`, [id]);

         if(result.rows.length === 0) 
            return res.status(404).json({message:'Farm Not Found'});

        if (req.user.role === 'OWNER' && result.rows[0].owner_id !== req.user.id) {

            return res.status(403).json({ message: 'Access forbidden' });
       }

       const updated = await pool.query
       (`UPDATE farms SET name = $1 WHERE id = $2 RETURNING *`, [name, id]);

       res.json(updated.rows[0]);

     }
     catch(err){
        res.status(500).json({message:'failed'});
     }
};

export const deleteFarm = async(req, res) => {

    const {id} = req.params;

    try{

        const result = await pool.query(`SELECT * FROM farms WHERE id = $1`, [id]);

        if (result.rows.length === 0) return res.status(404).json({ message: 'Farm not found' });

        if (req.user.role === 'OWNER' && result.rows[0].owner_id !== req.user.id) {
         return res.status(403).json({ message: 'Access forbidden' });
        }

       await pool.query(`DELETE FROM farms WHERE id = $1`, [id]);
       res.json({ message: 'Farm deleted successfully' });
   
 } 
  
  catch (err) {
    res.status(500).json({ message:'failed to delete farm' });
  }
    
}


