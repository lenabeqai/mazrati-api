
import {pool} from '../config/db.js';


export const addUserToFarm = async(req, res) => {
  const farm_id = req.params.id;
  const { user_id, role } = req.body;
  const requesterUserId = req.user.id;
  const requesterRole = req.user.role;


  try {
    // if owner, verify he owns the farm
    if (requesterRole === 'OWNER') {
      const ownerCheck = await pool.query(
        `SELECT id FROM farms WHERE id = $1 AND owner_id = $2`,
        [farm_id, requesterUserId]
      );

      if (ownerCheck.rowCount === 0) {
        return res.status(403).json({ message: 'You do not own this farm' });
      }
    }

    // check if user exists
    const userExists = await pool.query(
      `SELECT id FROM users WHERE id = $1`,
      [user_id]
    );

    if (userExists.rowCount === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // check if user already in farm
    const alreadyExists = await pool.query(
      `SELECT id FROM farm_users WHERE farm_id = $1 AND user_id = $2`,
      [farm_id, user_id]
    );

    if (alreadyExists.rowCount > 0) {
      return res.status(400).json({ message: 'User already exists in this farm' });
    }

    // add user to farm
    await pool.query(
      `INSERT INTO farm_users (farm_id, user_id, role) VALUES ($1, $2, $3)`,
      [farm_id, user_id, role]
    );

    return res.json({ message: 'User added to farm successfully' });
  }
  catch(err) {
    return res.status(500).json({ message: 'Failed to add user to farm'});
  }
}

export const updateUserRole = async(req, res) => {

    const {user_id, role} = req.body;

    try
    {
        const result = await pool.query(
            `UPDATE farm_users SET role = $1 WHERE user_id = $2`,[role, user_id]
        );
        res.json('user role updated successfully');
    }
    catch(err){
          res.status(500).json({message:'failed to update user role'});
    }
}

export const removeUserFromFarm = async(req, res) => {
    const { user_id, farm_id } = req.params; 

    try
    {
        const result = await pool.query(
            `DELETE FROM farm_users WHERE user_id = $1 AND farm_id = $2`, 
            [user_id, farm_id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'User not found in this farm' });
        }

        return res.json({ message: 'User removed successfully from farm' });
    }
    catch(err){
        return res.status(500).json({ message: 'Failed to remove user from farm' });
    }
}



export const getFarmUsers = async(req, res) => {
  try {
    const ownerId = req.user.id;

    const result = await pool.query(
      `SELECT fu.role, fu.user_id, u.name AS userName, u.email AS userEmail, f.name AS farmName, f.id As farm_id
       FROM farm_users fu 
       JOIN users u ON u.id = fu.user_id 
       JOIN farms f ON f.id = fu.farm_id
       WHERE f.owner_id = $1`, [ownerId]
    );

    return res.json(result.rows);
  }
  catch(err) {
    return res.status(500).json({ message: 'failed to fetch farm users' });
  }
}

export const getFarmersByFarmId = async (req, res) => {
  const { farm_id } = req.params;

  try {
    const result = await pool.query(
      `SELECT fu.user_id, u.name AS userName, u.email AS userEmail, fu.role
       FROM farm_users fu
       JOIN users u ON u.id = fu.user_id
       WHERE fu.farm_id = $1 AND fu.role = 'FARMER'`,
      [farm_id]
    );

    return res.json(result.rows);
  } catch (err) {
    return res.status(500).json({ message:'failed' });
  }
};
