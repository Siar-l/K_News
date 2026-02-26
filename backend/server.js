require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const authMiddleware = require('./middleware/authMiddleware');
const eventRoutes = require('./routes/eventRoutes');
const postRoutes = require('./routes/postRoutes');
const likeRoutes = require('./routes/likeRoutes');
const commentRoutes = require('./routes/commentsRoutes');
const chatRoutes = require('./routes/chatRoutes');
const memberRoutes = require('./routes/memberRoutes');
const profileRoutes = require('./routes/profileRoutes');


const app = express(); 
const PORT = 5000;

const http = require('http');
const { Server } = require('socket.io');

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// CORS aktivieren
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    next();
});

// Static files für Uploads
app.use('/uploads', express.static('uploads'));

app.use('/api/events', eventRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/profile', profileRoutes);


pool.connect()
    .then(() => console.log('Datenbank verbunden'))
    .catch(err => console.error('Datenbankverbindungsfehler', err));


app.get('/', (req, res) => {
    res.send('Server läuft');
});

// Geschützte Route
app.get('/api/protected', authMiddleware, (req, res) => {
  res.json({
    message: 'Zugriff erlaubt',
    user: req.user
  });
});

// Auth Routes NACH den anderen Routes
app.use('/api/auth', authRoutes);

app.post('/test', (req, res) => {
    console.log (req.body);
    res.json({ message: 'Daten empfangen',
         data: req.body });
});

// Online Users Tracking
const onlineUsers = new Map(); // username -> socket.id

// Socket.io Chat-Funktionalität
io.on('connection', (socket) => {
  console.log('Benutzer verbunden:', socket.id);

  // User kommt online
  socket.on('user_online', (data) => {
    const { username } = data;
    if (username) {
      onlineUsers.set(username, socket.id);
      console.log(`${username} ist online`);
      
      // Alle Online-Benutzer an alle senden
      io.emit('users_online', Array.from(onlineUsers.keys()));
      
      // Allen anderen mitteilen, dass ein User online gekommen ist
      socket.broadcast.emit('user_connected', { username });
    }
  });

  // User geht offline
  socket.on('user_offline', (data) => {
    const { username } = data;
    if (username && onlineUsers.has(username)) {
      onlineUsers.delete(username);
      console.log(`${username} ist offline`);
      io.emit('users_online', Array.from(onlineUsers.keys()));
      socket.broadcast.emit('user_disconnected', { username });
    }
  });

  // Neue Nachricht empfangen
  socket.on('chat_message', async (data) => {
    try {
      const { message, userId, username } = data;

      // Nachricht in Datenbank speichern
      const result = await pool.query(
        'INSERT INTO chat_messages (message, user_id, username) VALUES ($1, $2, $3) RETURNING *',
        [message, userId, username]
      );

      const savedMessage = result.rows[0];

      // Nachricht an alle Clients senden
      io.emit('chat_message', {
        id: savedMessage.id,
        message: savedMessage.message,
        username: savedMessage.username,
        created_at: savedMessage.created_at
      });

      console.log('Nachricht gesendet:', savedMessage);
    } catch (error) {
      console.error('Fehler beim Speichern der Nachricht:', error);
      socket.emit('error', { message: 'Fehler beim Senden der Nachricht' });
    }
  });

  // Benutzer trennt Verbindung
  socket.on('disconnect', () => {
    console.log('Benutzer getrennt:', socket.id);
    
    // Finde und entferne den User aus der Online-Liste
    for (let [username, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(username);
        console.log(`${username} hat die Verbindung getrennt`);
        io.emit('users_online', Array.from(onlineUsers.keys()));
        socket.broadcast.emit('user_disconnected', { username });
        break;
      }
    }
  });
});

server.listen(PORT, () => {
    console.log(`Server läuft auf http://localhost:${PORT}`);
});


