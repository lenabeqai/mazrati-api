import {pool} from '../config/db.js';

export const getAdminDashboard = async (req, res) => {
  try {
    const [farms, users, trees, tasks, treeStatus] = await Promise.all([

      pool.query(`SELECT COUNT(*) FROM farms`),

      pool.query(`SELECT COUNT(*) FROM users`),

      pool.query(`SELECT COUNT(*) FROM trees`),

      pool.query(`SELECT COUNT(*) FROM tasks WHERE status = 'Pending'`),

      pool.query(
        `SELECT treestatus AS label, COUNT(*) AS value 
         FROM trees 
         GROUP BY treestatus`
      ),
    ]);

    return res.json({
      totalFarms:  parseInt(farms.rows[0].count),
      totalUsers:  parseInt(users.rows[0].count),
      totalTrees:  parseInt(trees.rows[0].count),
      activeTasks: parseInt(tasks.rows[0].count),
      treeStatus:  treeStatus.rows,
    });

  } catch (err) {
    return res.status(500).json({ message: 'Failed to load admin dashboard' });
  }
};

export const getOwnerDashboard = async (req, res) => {
 
  const ownerId = req.user.role === 'ADMIN' ? req.params.id : req.user.id;

  try {
    const [farms, workers, trees, tasks, treeStatus] = await Promise.all([

      pool.query(
        `SELECT COUNT(*) FROM farms 
         WHERE owner_id = $1`,
        [ownerId]
      ),

      pool.query(
        `SELECT COUNT(*) FROM farm_users fu
         JOIN farms f ON f.id = fu.farm_id
         WHERE f.owner_id = $1`,
        [ownerId]
      ),

      pool.query(
        `SELECT COUNT(*) FROM trees t
         JOIN farms f ON f.id = t.farm_id
         WHERE f.owner_id = $1`,
        [ownerId]
      ),

    pool.query(
  `SELECT COUNT(*) FROM tasks t
   JOIN trees tr ON tr.id = t.tree_id
   JOIN farms f ON f.id = tr.farm_id
   WHERE f.owner_id = $1 AND t.status = 'Pending'`,
  [ownerId]
),
      pool.query(
        `SELECT t.treestatus AS label, COUNT(*) AS value
         FROM trees t
         JOIN farms f ON f.id = t.farm_id
         WHERE f.owner_id = $1
         GROUP BY t.treestatus`,
        [ownerId]
      ),
    ]);

    return res.json({
      totalFarms:   parseInt(farms.rows[0].count),
      totalWorkers: parseInt(workers.rows[0].count),
      totalTrees:   parseInt(trees.rows[0].count),
      activeTasks:  parseInt(tasks.rows[0].count),
      treeStatus:   treeStatus.rows,
    });

  } catch (err) {
    return res.status(500).json({ message: 'Failed to load owner dashboard' });
  }

};