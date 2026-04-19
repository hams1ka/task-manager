const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// GET all tasks
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM tasks WHERE user_id=$1 ORDER BY position ASC, created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ message: 'Error fetching tasks', error: err.message }); }
});

// GET single task with subtasks and comments
router.get('/:id', async (req, res) => {
  try {
    const task = await pool.query('SELECT * FROM tasks WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    if (task.rows.length === 0) return res.status(404).json({ message: 'Task not found' });

    const subtasks = await pool.query('SELECT * FROM subtasks WHERE task_id=$1 ORDER BY created_at ASC', [req.params.id]);
    const comments = await pool.query('SELECT * FROM comments WHERE task_id=$1 ORDER BY created_at ASC', [req.params.id]);

    res.json({ ...task.rows[0], subtasks: subtasks.rows, comments: comments.rows });
  } catch (err) { res.status(500).json({ message: 'Error fetching task' }); }
});

// POST create task
router.post('/', async (req, res) => {
  const { title, description, status, priority, start_date, end_date, position } = req.body;
  if (!title) return res.status(400).json({ message: 'Title is required' });
  try {
    const result = await pool.query(
      `INSERT INTO tasks (user_id, title, description, status, priority, start_date, end_date, position)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [req.user.id, title, description, status||'todo', priority||'medium', start_date, end_date, position||0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ message: 'Error creating task', error: err.message }); }
});

// PUT update task
router.put('/:id', async (req, res) => {
  const { title, description, status, priority, start_date, end_date, position } = req.body;
  try {
    const result = await pool.query(
      `UPDATE tasks SET
        title=COALESCE($1,title), description=COALESCE($2,description),
        status=COALESCE($3,status), priority=COALESCE($4,priority),
        start_date=COALESCE($5,start_date), end_date=COALESCE($6,end_date),
        position=COALESCE($7,position)
       WHERE id=$8 AND user_id=$9 RETURNING *`,
      [title, description, status, priority, start_date, end_date, position, req.params.id, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Task not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ message: 'Error updating task', error: err.message }); }
});

// DELETE task
router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM tasks WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted', id: req.params.id });
  } catch (err) { res.status(500).json({ message: 'Error deleting task' }); }
});

// --- SUBTASKS ---
router.get('/:id/subtasks', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM subtasks WHERE task_id=$1 ORDER BY created_at ASC', [req.params.id]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ message: 'Error fetching subtasks' }); }
});

router.post('/:id/subtasks', async (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ message: 'Title required' });
  try {
    const result = await pool.query(
      'INSERT INTO subtasks (task_id, title) VALUES ($1,$2) RETURNING *',
      [req.params.id, title]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ message: 'Error creating subtask' }); }
});

router.put('/subtasks/:sid', async (req, res) => {
  const { title, completed } = req.body;
  try {
    const result = await pool.query(
      'UPDATE subtasks SET title=COALESCE($1,title), completed=COALESCE($2,completed) WHERE id=$3 RETURNING *',
      [title, completed, req.params.sid]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ message: 'Error updating subtask' }); }
});

router.delete('/subtasks/:sid', async (req, res) => {
  try {
    await pool.query('DELETE FROM subtasks WHERE id=$1', [req.params.sid]);
    res.json({ message: 'Subtask deleted' });
  } catch (err) { res.status(500).json({ message: 'Error deleting subtask' }); }
});

// --- COMMENTS ---
router.get('/:id/comments', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM comments WHERE task_id=$1 ORDER BY created_at ASC', [req.params.id]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ message: 'Error fetching comments' }); }
});

router.post('/:id/comments', async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ message: 'Content required' });
  try {
    const result = await pool.query(
      'INSERT INTO comments (task_id, user_id, content) VALUES ($1,$2,$3) RETURNING *',
      [req.params.id, req.user.id, content]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ message: 'Error creating comment' }); }
});

router.delete('/comments/:cid', async (req, res) => {
  try {
    await pool.query('DELETE FROM comments WHERE id=$1 AND user_id=$2', [req.params.cid, req.user.id]);
    res.json({ message: 'Comment deleted' });
  } catch (err) { res.status(500).json({ message: 'Error deleting comment' }); }
});

module.exports = router;