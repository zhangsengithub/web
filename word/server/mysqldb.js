const express = require('express');
const mysql = require('mysql2/promise');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());

// 数据库配置
const dbConfig = {
    host: '119.8.232.141',
    user: 'root',
    password: 'zhangsen',
    database: 'word'
};

// 创建数据库连接池
const pool = mysql.createPool(dbConfig);

// 学习状态更新接口（标记为已学习）
app.post('/api/learned-words', async(req, res) => {
    try {
        const { user_id, word_id } = req.body;

        // 验证输入
        if (!user_id || !word_id) {
            return res.status(400).json({
                success: false,
                message: 'user_id 和 word_id 不能为空'
            });
        }

        // 检查是否为数字
        if (isNaN(user_id) || isNaN(word_id)) {
            return res.status(400).json({
                success: false,
                message: 'user_id 和 word_id 必须是有效数字'
            });
        }

        const connection = await pool.getConnection();
        try {
            // 检查单词是否存在
            const [wordCheck] = await connection.execute(
                'SELECT id FROM english_vocabularies WHERE id = ?', [word_id]
            );

            if (wordCheck.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: '指定的单词不存在'
                });
            }

            // 检查是否已学习过
            const [existingRecord] = await connection.execute(
                'SELECT id FROM user_learned_words WHERE user_id = ? AND word_id = ?', [user_id, word_id]
            );

            if (existingRecord.length > 0) {
                return res.status(200).json({
                    success: true,
                    message: '该单词已标记为已学习',
                    data: {
                        id: existingRecord[0].id,
                        user_id,
                        word_id
                    }
                });
            }

            // 插入学习记录
            const [result] = await connection.execute(
                'INSERT INTO user_learned_words (user_id, word_id) VALUES (?, ?)', [user_id, word_id]
            );

            res.status(201).json({
                success: true,
                message: '学习记录添加成功',
                data: {
                    id: result.insertId,
                    user_id,
                    word_id
                }
            });
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('添加学习记录出错:', error);
        res.status(500).json({
            success: false,
            message: '服务器内部错误',
            error: error.message
        });
    }
});

// 标记为未学习接口
app.delete('/api/learned-words/:user_id/:word_id', async(req, res) => {
    try {
        printf('Received request to delete learned word for user_id: %s, word_id: %s', req.params.user_id, req.params.word_id);
        const user_id = req.params.user_id;
        const word_id = req.params.word_id;

        // 验证输入
        if (!user_id || !word_id) {
            return res.status(400).json({
                success: false,
                message: 'user_id 和 word_id 不能为空'
            });
        }

        // 检查是否为数字
        if (isNaN(user_id) || isNaN(word_id)) {
            return res.status(400).json({
                success: false,
                message: 'user_id 和 word_id 必须是有效数字'
            });
        }

        const connection = await pool.getConnection();
        try {
            // 删除学习记录
            const [result] = await connection.execute(
                'DELETE FROM user_learned_words WHERE user_id = ? AND word_id = ?', [user_id, word_id]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: '未找到该学习记录'
                });
            }

            res.json({
                success: true,
                message: '已标记为未学习',
                data: {
                    user_id,
                    word_id,
                    affectedRows: result.affectedRows
                }
            });
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('删除学习记录出错:', error);
        res.status(500).json({
            success: false,
            message: '服务器内部错误',
            error: error.message
        });
    }
});

// 检查学习状态接口
app.get('/api/learned-status/:user_id/:word_id', async(req, res) => {
    try {
        const user_id = req.params.user_id;
        const word_id = req.params.word_id;

        // 验证输入
        if (!user_id || !word_id) {
            return res.status(400).json({
                success: false,
                message: 'user_id 和 word_id 不能为空'
            });
        }

        // 检查是否为数字
        if (isNaN(user_id) || isNaN(word_id)) {
            return res.status(400).json({
                success: false,
                message: 'user_id 和 word_id 必须是有效数字'
            });
        }

        const connection = await pool.getConnection();
        try {
            // 检查学习状态
            const [record] = await connection.execute(
                'SELECT * FROM user_learned_words WHERE user_id = ? AND word_id = ?', [user_id, word_id]
            );

            res.json({
                success: true,
                data: {
                    is_learned: record.length > 0,
                    record: record[0] || null
                }
            });
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('检查学习状态出错:', error);
        res.status(500).json({
            success: false,
            message: '服务器内部错误',
            error: error.message
        });
    }
});

// 获取用户学习记录的接口
app.get('/api/learned-words/:user_id', async(req, res) => {
    try {
        const user_id = req.params.user_id;

        // 验证用户ID
        if (isNaN(user_id)) {
            return res.status(400).json({
                success: false,
                message: '无效的用户ID'
            });
        }

        const connection = await pool.getConnection();
        try {
            // 获取用户学习记录
            const [records] = await connection.execute(
                `SELECT lw.id, lw.word_id, lw.learned_at, 
                v.english_word, v.phonetic_symbol, v.chinese_mean
         FROM user_learned_words lw
         JOIN english_vocabularies v ON lw.word_id = v.id
         WHERE lw.user_id = ?`, [user_id]
            );

            res.json({
                success: true,
                data: records
            });
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('获取学习记录出错:', error);
        res.status(500).json({
            success: false,
            message: '服务器内部错误',
            error: error.message
        });
    }
});

// 更新图片URL的接口
app.put('/api/vocabulary/image/:id', async(req, res) => {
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
                'UPDATE english_vocabularies SET img_url = ? WHERE id = ?', [img_url, id]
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

// 获取所有词汇的API
app.get('/api/vocabularies', async(req, res) => {
    try {
        const connection = await pool.getConnection();
        try {
            const [rows] = await connection.execute(
                'SELECT * FROM english_vocabularies where id not in (select word_id from user_learned_words) order by id,category limit 3'
            );
            res.json({
                success: true,
                data: rows
            });
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('获取词汇出错:', error);
        res.status(500).json({
            success: false,
            message: '获取词汇失败',
            error: error.message
        });
    }
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});