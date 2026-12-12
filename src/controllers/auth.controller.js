import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

export const register = async (req, res) => {
  const { name, email, password, role } = req.body;
  try {

    if (!email || !email.includes('@')) {
  return res.status(400).json({ message: 'Invalid email' });
}

if (!password || password.length < 6) {
  return res.status(400).json({ message: 'Password must be at least 6 chars' });
}
    
    const existing = await pool.query(
  'SELECT 1 FROM users WHERE email = $1',
  [email]
);

if (existing.rows.length > 0) {
  return res.status(400).json({ message: 'Email already exists' });
}
    
    const hash = await bcrypt.hash(password, 12);

    
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [name, email, hash, role]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
res.status(500).json({ message: 'failed to register' });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query(
      `SELECT * FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0)
      return res.status(401).json({ message: 'Invalid credentials' });

    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid)
      return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: 'failed to login' });
  }
};


export const getAllUsersNoPagination = async (req, res) => {
  const result = await pool.query(
    `SELECT id, name, email, role FROM users ORDER BY id`
  );
  return res.json(result.rows);
};

export const getallusers = async(req, res) => {

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

  try {

     const result = await pool.query(`SELECT * FROM users LIMIT $1 OFFSET $2`, [limit, offset]);

     const totalcount = await pool.query(`
      SELECT COUNT(*) 
      FROM users
    `);

     const total = parseInt(totalcount.rows[0].count);

    res.json({
      data: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit)
    });

  }
  catch(err){
    res.status(500).json({message:'Failed to fetch users'});
  }
}

export const updateuser = async(req, res) =>
{
  const {name, email, role} = req.body;
  const {id} = req.params;

  try{
    const result = await pool.query(`
       UPDATE users SET name=$1, email=$2, role=$3
       WHERE id=$4`, [name, email, role, id]);

       res.json('user updated successfully');
  }
  catch(err){
    res.status(500).json({message:'Failed to update user'});
  }
}

export const deleteuser = async(req, res) => {
 const {id} = req.params;

 try
 {
   const result = await pool.query(`DELETE FROM users WHERE id = $1`, [id])
   res.json('user deleted successfully')
 }
 catch(err)
 {
   res.status(500).json({message:'failed to delete user'});
 }

}