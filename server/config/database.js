const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, '..', 'database.json');

let dbData = null;

const readDB = () => {
  if (dbData) return dbData;
  
  try {
    if (fs.existsSync(dbPath)) {
      const data = fs.readFileSync(dbPath, 'utf-8');
      dbData = JSON.parse(data);
      return dbData;
    }
  } catch (error) {
    console.error('读取数据库失败:', error);
  }
  
  return { users: [], tasks: [] };
};

const writeDB = async (data) => {
  dbData = data;
  try {
    await fs.promises.writeFile(dbPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('写入数据库失败:', error);
    throw error;
  }
};

const initDatabase = async () => {
  const data = readDB();
  
  if (!data.notifications) {
    data.notifications = [];
  }
  if (!data.taskRatings) {
    data.taskRatings = [];
  }
  if (!data.weeklyReports) {
    data.weeklyReports = [];
  }
  if (!data.internEvaluations) {
    data.internEvaluations = [];
  }
  
  if (data.users.length === 0) {
    const hashedPassword = await bcrypt.hash('123456', 10);
    
    data.users.push({
      id: uuidv4(),
      username: 'mentor1',
      password: hashedPassword,
      name: '张导师',
      role: 'mentor',
      email: 'mentor1@example.com',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    
    data.users.push({
      id: uuidv4(),
      username: 'mentor2',
      password: hashedPassword,
      name: '李导师',
      role: 'mentor',
      email: 'mentor2@example.com',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    
    data.users.push({
      id: uuidv4(),
      username: 'intern1',
      password: hashedPassword,
      name: '李实习生',
      role: 'intern',
      email: 'intern1@example.com',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    
    data.users.push({
      id: uuidv4(),
      username: 'intern2',
      password: hashedPassword,
      name: '王实习生',
      role: 'intern',
      email: 'intern2@example.com',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    
    await writeDB(data);
    
    console.log('初始化用户已创建:');
    console.log('导师账号: mentor1 / 123456 (张导师)');
    console.log('导师账号: mentor2 / 123456 (李导师 - 围观导师)');
    console.log('实习生账号: intern1 / 123456');
    console.log('实习生账号: intern2 / 123456');
  }
  
  console.log('数据库已初始化');
};

module.exports = {
  readDB,
  writeDB,
  initDatabase,
};
