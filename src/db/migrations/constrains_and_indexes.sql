
BEGIN;

-- 1) A user can be in a farm only once.
--    check:  SELECT farm_id, user_id, count(*) FROM farm_users GROUP BY 1, 2 HAVING count(*) > 1;
ALTER TABLE public.farm_users
  ADD CONSTRAINT farm_users_farm_user_unique UNIQUE (farm_id, user_id);

-- 2) A tree must belong to a farm (the permission checks rely on trees.farm_id).
--    check:  SELECT id FROM trees WHERE farm_id IS NULL;
ALTER TABLE public.trees
  ALTER COLUMN farm_id SET NOT NULL;

-- 3) Tree codes are unique inside one farm.
--    check:  SELECT farm_id, code, count(*) FROM trees GROUP BY 1, 2 HAVING count(*) > 1;
ALTER TABLE public.trees
  ADD CONSTRAINT trees_farm_code_unique UNIQUE (farm_id, code);

-- Indexes. Until now only primary keys and unique columns were indexed.

-- Tree history and "tasks by farm": filter by tree, sort by date.
CREATE INDEX IF NOT EXISTS ix_tasks_tree_date
  ON public.tasks (tree_id, task_date DESC);

-- Farmer screens (my tasks, completed tasks).
CREATE INDEX IF NOT EXISTS ix_tasks_farmer_status
  ON public.tasks (farmer_id, status, task_date DESC);

-- Tree history also finds multi-tree tasks. A GIN index answers "@>" (contains) and "&&",
-- but NOT "= ANY(...)", so the history query is written as: tk.trees_ids @> ARRAY[$1::int]
CREATE INDEX IF NOT EXISTS ix_tasks_trees_ids
  ON public.tasks USING GIN (trees_ids);

-- Daily job: next healthy trees of one farm. Partial index: only 'Healthy' rows are stored.
CREATE INDEX IF NOT EXISTS ix_trees_job
  ON public.trees (farm_id, task_order NULLS FIRST, id)
  WHERE treestatus = 'Healthy';

-- Photos shown in the tree history.
CREATE INDEX IF NOT EXISTS ix_tree_images_task
  ON public.tree_images (task_id);

-- Notification list: one user, newest first.
CREATE INDEX IF NOT EXISTS ix_notifications_user_created
  ON public.notifications (user_id, created_at DESC);

-- Unread counter: tiny index, because most notifications are already read.
CREATE INDEX IF NOT EXISTS ix_notifications_unread
  ON public.notifications (user_id) WHERE is_read = false;

-- No extra index on farm_users: the unique constraint above (farm_id, user_id) already serves the permission check.

COMMIT;
