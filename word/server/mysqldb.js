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
// 创建数据库连接池
const pool = mysql.createPool(dbConfig);

// 更新图片URL的接口
app.put('/api/vocabulary/image/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { img_url } = req.body;

    // 验证输入
    if (!img_url) {
      return res.status(400).json({ error: '图片URL不能为空' });
    }

    // 检查ID是否为数字
    if (isNaN(id)) {
      return res.status(400).json({ error: '无效的词汇ID' });
    }

    // 更新数据库
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(
        'UPDATE english_vocabularies SET img_url = ? WHERE id = ?',
        [img_url, id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: '未找到指定的词汇' });
      }

      res.json({ 
        success: true,
        message: '图片更新成功',
        affectedRows: result.affectedRows
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('更新图片出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});
// 获取所有用户的API
app.get('/api/users', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    try {
      const [rows] = await connection.execute('SELECT * FROM english_vocabularies order by id limit 6');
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
