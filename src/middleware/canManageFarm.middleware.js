
import { pool } from '../config/db.js';


const toInt = (val) => {
  if (val === null || val === undefined || val === '' || val === 'null') return null;
  const parsed = Number.parseInt(val, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const fail = (status, message) => ({ status, message });

const farmOfTree = async (treeId) => {
  const result = await pool.query('SELECT farm_id FROM trees WHERE id = $1', [treeId]);
  if (result.rows.length === 0) return fail(404, 'Tree not found');
  return { farmId: result.rows[0].farm_id, fromRecord: true };
};

const farmOfTask = async (taskId) => {
  const result = await pool.query(
    `SELECT ta.id, ta.farmer_id, t.farm_id
     FROM tasks ta
     JOIN trees t ON ta.tree_id = t.id
     WHERE ta.id = $1`,
    [taskId]
  );
  if (result.rows.length === 0) return fail(404, 'Task not found');
  const row = result.rows[0];
  return { farmId: row.farm_id, fromRecord: true, task: { id: row.id, farmerId: row.farmer_id } };
};

const farmOfTrees = async (treeIds) => {
  const ids = [...new Set(treeIds.map(toInt))];
  if (ids.some((id) => id === null)) return fail(400, 'tree_ids must be numbers');

  const result = await pool.query('SELECT id, farm_id FROM trees WHERE id = ANY($1::int[])', [ids]);
  if (result.rows.length !== ids.length) return fail(404, 'Tree not found');

  const farms = new Set(result.rows.map((row) => row.farm_id));
  if (farms.size !== 1) return fail(400, 'All trees must belong to the same farm');

  return { farmId: result.rows[0].farm_id, fromRecord: true };
};

const resolveFarm = async (req) => {
  const params = req.params || {};
  const body = req.body || {};

  const treeId = toInt(params.tree_id);
  if (treeId) return farmOfTree(treeId);

  const taskId = toInt(params.task_id) ?? toInt(body.task_id);
  if (taskId) return farmOfTask(taskId);

  if (Array.isArray(body.tree_ids) && body.tree_ids.length > 0) return farmOfTrees(body.tree_ids);

  const bodyTreeId = toInt(body.tree_id);
  if (bodyTreeId) return farmOfTree(bodyTreeId);

  const farmId = toInt(params.farm_id) ?? toInt(params.id) ?? toInt(body.farm_id);
  if (farmId) return { farmId, fromRecord: false };

  return fail(400, 'farm_id is required (directly or via tree_id/task_id)');
};

export const canManageFarm = (allowedRoles = []) => {
  return async (req, res, next) => {

       const deny = (status, message) => {
           //discardUploadedFile(req);
           return res.status(status).json({ message });
         }

    try {
      const userId = req.user.id;
      const resolved = await resolveFarm(req);

      if (resolved.status) return deny(resolved.status, resolved.message);

      const { farmId, fromRecord, task } = resolved;

      const claimedFarmId = toInt(req.body?.farm_id);
      if (fromRecord && claimedFarmId && claimedFarmId !== farmId) {
        return deny(400, 'farm_id does not match the selected tree or task');
      }

      req.farmId = farmId;

 
      if (req.user.role === 'ADMIN') return next();

      const membership = await pool.query(
        `SELECT role FROM farm_users
         WHERE farm_id = $1 AND user_id = $2 AND role = ANY($3::text[])
         LIMIT 1`,
        [farmId, userId, allowedRoles]
      );

      if (membership.rows.length === 0) {
        return deny(403, 'You do not have permission for this farm');
      }

      if (task && membership.rows[0].role === 'FARMER' && Number(task.farmerId) !== Number(userId)) {
        return deny(403, 'This task is not assigned to you');
      }

      return next();
    } catch (err) {
      console.error(err);
      return deny(500, 'Error checking farm permissions');
   
    }
  };
};
