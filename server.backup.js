const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

app.use('/phaser', express.static(
    path.join(__dirname, 'node_modules/phaser/dist')
));

io.on('connection', (socket) => {
    console.log('Jogador conectado:', socket.id);

    socket.on('disconnect', () => {
        console.log('Jogador desconectado:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, '0.0.0.0', () => {
    console.log(`World RPG rodando na porta ${PORT}`);
});
