import {pool} from '../config/db.js';
//import pool from '../config/db.js';

export const newNotification = async(user_id, title, message) => {

    await pool.query(`INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)`
        ,[user_id, title, message]
    );

}