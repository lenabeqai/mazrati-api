import {pool} from '../config/db.js';


export const getMyNotifications = async (req, res) => {
  const userId = req.user.id;

  const result = await pool.query(
    `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );

  res.json(result.rows);
};

export const markAsRead = async (req, res) => {
  const { id } = req.params;
const userId = req.user.id;

  const result = await pool.query(
    `UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING *` ,
    [id, userId]
  );

   if (result.rowCount === 0)
      return res.status(404).json({ message: 'Notification not found' });

    return res.json({ message: 'Notification marked as read' });
};

// get unread notifications count
export const getUnreadCount = async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await pool.query(
      `SELECT COUNT(*) FROM notifications 
       WHERE user_id = $1 AND is_read = false`,
      [userId]
    );
    return res.json({ count: parseInt(result.rows[0].count) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch unread count' });
  }
};


// mark all notifications as read
export const markAllAsRead = async (req, res) => {
  const userId = req.user.id;

  try {
    await pool.query(
      `UPDATE notifications SET is_read = true 
       WHERE user_id = $1 AND is_read = false`,
      [userId]
    );
    return res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to mark all as read'});
  }
};

// delete a notification
export const deleteNotification = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const result = await pool.query(
      `DELETE FROM notifications WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rowCount === 0)
      return res.status(404).json({ message: 'Notification not found' });

    return res.json({ message: 'Notification deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete notification' });
  }
};

// create a notification (called internally or by admin)
export const createNotification = async (userId, title, message) => {
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, is_read) 
       VALUES ($1, $2, $3, false)`,
      [userId, title, message]
    );
  } catch (err) {
    console.error('Failed to create notification:');
  }
};