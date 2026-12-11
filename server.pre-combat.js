const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(
    path.join(__dirname, 'public')
));

app.use('/phaser', express.static(
    path.join(__dirname, 'node_modules/phaser/dist')
));

const players = {};
let nextId = 1;

function isBlocked(x, y) {
    if (x < 0 || y < 0 || x >= 60 || y >= 60)
        return true;

    const pathTile =
        x === 30 || x === 31 ||
        y === 30 || y === 31;

    const water =
        (x-42)**2 + (y-20)**2 < 48;

    const tree =
        !pathTile && !water &&
        (x*13+y*17)%11 === 0;

    return water || tree;
}

io.on('connection', socket => {

    players[socket.id] = {
        id: socket.id,
        name: 'Player ' + nextId++,
        x: 30,
        y: 30,
        hp: 150,
        maxHp: 150,
        mana: 50,
        level: 1,
        lastMove: 0
    };

    socket.emit('currentPlayers', players);

    socket.broadcast.emit(
        'newPlayer', players[socket.id]
    );

    io.emit(
        'onlineCount',
        Object.keys(players).length
    );

    socket.on('move', data => {

        const p = players[socket.id];

        if (!p || !data) return;

        const {dx, dy} = data;

        if (!Number.isInteger(dx) ||
            !Number.isInteger(dy) ||
            Math.abs(dx)+Math.abs(dy)!==1)
            return;

        const now = Date.now();

        if (now-p.lastMove < 150) return;

        const nx = p.x+dx;
        const ny = p.y+dy;

        if (isBlocked(nx,ny)) return;

        p.x = nx;
        p.y = ny;
        p.lastMove = now;

        io.emit('playerMoved', p);
    });

    socket.on('disconnect', () => {

        delete players[socket.id];

        io.emit('playerLeft', socket.id);

        io.emit(
            'onlineCount',
            Object.keys(players).length
        );
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT,'0.0.0.0',()=>{
    console.log(
        `World RPG Multiplayer - porta ${PORT}`
    );
});
