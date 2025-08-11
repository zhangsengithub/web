const express = require('express');
const mysql = require('mysql2/promise');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());
//mysql -uroot -pzhangsen -h119.8.232.141

// 数据库配置
const dbConfig = {
  host: '119.8.232.141',
  user: 'root',
  password: 'zhangsen',
  database: 'word'
};

// 获取所有用户的API
app.get('/api/users', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    try {
      const [rows] = await connection.execute('SELECT * FROM english_vocabularies limit 10');
      res.json({
        success: true,
        data: rows
      });
    } finally {
      await connection.end();
    }
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

// 获取单个用户的API
app.get('/api/users/:id', async (req, res) => {
  const userId = req.params.id;
  
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM users WHERE id = ?',
        [userId]
      );
      
      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      res.json({
        success: true,
        data: rows[0]
      });
    } finally {
      await connection.end();
    }
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user',
      error: error.message
    });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
