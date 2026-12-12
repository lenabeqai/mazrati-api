import cron from 'node-cron';
import { pool } from '../config/db.js';
import { newNotification } from '../controllers/notification.helper.js';

const TASKS_PER_DAY = 10;

export const startDailyTaskJob = () => {
  cron.schedule('0 0 * * *', async () => {
    console.log('Running daily task job:', new Date().toISOString());
    await createDailyTasks();
  });
  console.log('✅ Daily task job scheduled');
};

export const createDailyTasks = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const farmslist = await client.query(`SELECT id FROM farms`);
    console.log('farms:', farmslist.rows);

    for (const farm of farmslist.rows) {

      // step 1 — get next 10 trees for this farm that haven't been tasked today
      let treesResult = await client.query(
        `SELECT id, farm_id, code, task_order
         FROM trees
         WHERE treestatus = 'Healthy'
         AND farm_id = $1
         AND (last_task_date IS NULL OR last_task_date < CURRENT_DATE)
         ORDER BY task_order ASC NULLS FIRST, id ASC
         LIMIT $2`,
        [farm.id, TASKS_PER_DAY]
      );

      let trees = treesResult.rows;
      console.log(`farm ${farm.id} trees:`, trees);

      // step 2 — if no trees found reset cycle for THIS farm only
      if (trees.length === 0) {
        console.log(`Farm ${farm.id} — all trees tasked, resetting cycle...`);

        // ✅ reset only trees belonging to this farm
        await client.query(
          `UPDATE trees 
           SET last_task_date = NULL, task_order = 0
           WHERE farm_id = $1`,
          [farm.id]
        );

        // fetch first 10 after reset
        const resetResult = await client.query(
          `SELECT id, farm_id, code
           FROM trees
           WHERE treestatus = 'Healthy'
           AND farm_id = $1
           ORDER BY id ASC
           LIMIT $2`,
          [farm.id, TASKS_PER_DAY]
        );

        trees = resetResult.rows;
      }

      if (trees.length === 0) {
        console.log(`Farm ${farm.id} — no healthy trees found, skipping`);
        continue; // ✅ use continue not return — so other farms still get processed
      }

      // step 3 — get engineer, owner and farmer for this farm
      const engineerResult = await client.query(
        `SELECT user_id FROM farm_users 
         WHERE farm_id = $1 AND role = 'ENGINEER' LIMIT 1`,
        [farm.id]
      );
      const engineerId = engineerResult.rows[0]?.user_id;

      const ownerResult = await client.query(
        `SELECT user_id FROM farm_users 
         WHERE farm_id = $1 AND role = 'OWNER' LIMIT 1`,
        [farm.id]
      );
      const ownerId = ownerResult.rows[0]?.user_id;

      const farmerResult = await client.query(
        `SELECT user_id FROM farm_users 
         WHERE farm_id = $1 AND role = 'FARMER' LIMIT 1`,
        [farm.id]
      );
      const farmerId = farmerResult.rows[0]?.user_id;

      // step 4 — create task for each tree
      for (const tree of trees) {
        await client.query(
          `INSERT INTO tasks (tree_id, farmer_id, task_date, status, assigned_by)
           VALUES ($1, $2, CURRENT_DATE, 'Pending', $3)`,
          [tree.id, farmerId, ownerId]
        );

        // step 5 — update last_task_date and task_order
        await client.query(
          `UPDATE trees 
           SET last_task_date = CURRENT_DATE,
               task_order = task_order + 1
           WHERE id = $1`,
          [tree.id]
        );
      }

      // step 6 — notify farmer
      if (farmerId) {
        await newNotification(
          farmerId,
          'New Task Assigned',
          'A new task was added to you',
          JSON.stringify({ farmId: farm.id, count: trees.length })
        );
      }

      console.log(`✅ Farm ${farm.id} — created tasks for ${trees.length} trees`);
    }

    await client.query('COMMIT');
    console.log('✅ Daily task job completed');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Daily task job failed:', err.message);
  } finally {
    client.release();
  }
};