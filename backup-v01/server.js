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
const monsters = {};

const types = {
    Rat: {hp:20, xp:5, min:1, max:3, gold:2},
    Orc: {hp:70, xp:25, min:5, max:12, gold:8},
    Skeleton: {hp:100, xp:40, min:8, max:18, gold:15}
};

function spawnMonster(id, name, x, y) {
    const t = types[name];

    if (isBlocked(x,y)) {
        for (let i=0; i<60; i++) {
            const nx = x + (i%7)-3;
            const ny = y + Math.floor(i/7)-3;
            if (!isBlocked(nx,ny)) {
                x=nx;
                y=ny;
                break;
            }
        }
    }

    monsters[id] = {
        id,name,x,y,
        homeX:x,homeY:y,
        hp:t.hp,maxHp:t.hp,
        alive:true
    };
}

function distance(a,b) {
    return Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
}

function randomDamage(min,max) {
    return Math.floor(Math.random()*(max-min+1))+min;
}

function moveMonster(m, target) {
    const dx = Math.sign(target.x-m.x);
    const dy = Math.sign(target.y-m.y);

    const options = [
        [m.x+dx,m.y],
        [m.x,m.y+dy]
    ];

    for (const [x,y] of options) {
        if ((x!==m.x || y!==m.y) &&
            !isBlocked(x,y) &&
            !Object.values(players).some(p=>p.x===x && p.y===y) &&
            !Object.values(monsters).some(n=>n.id!==m.id && n.alive && n.x===x && n.y===y)) {
            m.x=x;
            m.y=y;
            break;
        }
    }
}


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
        lastMove: 0,
        xp: 0,
        gold: 0,
        target: null
    };

    socket.emit('currentPlayers', players);
    socket.emit('monsters', monsters);
    socket.emit('stats', players[socket.id]);

    socket.on('attackMonster', id => {
        const p = players[socket.id];
        if (!p || typeof id !== 'string') return;

        if (p.target === id) {
            p.target = null;
        } else if (monsters[id]?.alive &&
                   distance(p,monsters[id]) <= 12) {
            p.target = id;
        }

        socket.emit('target', p.target);
    });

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

spawnMonster('rat1','Rat',34,30);
spawnMonster('rat2','Rat',27,33);
spawnMonster('rat3','Rat',35,34);
spawnMonster('orc1','Orc',39,30);
spawnMonster('orc2','Orc',24,30);
spawnMonster('sk1','Skeleton',30,40);

setInterval(() => {

    for (const p of Object.values(players)) {

        const m = monsters[p.target];

        if (!m || !m.alive || distance(p,m)>12) {
            if (p.target) {
                p.target=null;
                io.to(p.id).emit('target',null);
            }
            continue;
        }

        if (distance(p,m)>1) continue;

        const damage = randomDamage(5,12)+p.level-1;

        m.hp = Math.max(0,m.hp-damage);

        io.emit('damage',{
            x:m.x,y:m.y,
            amount:damage
        });

        if (m.hp===0) {
            m.alive=false;

            const t=types[m.name];

            p.xp+=t.xp;
            p.gold+=t.gold;

            while (p.xp>=p.level*50) {
                p.xp-=p.level*50;
                p.level++;
                p.maxHp+=10;
                p.hp=p.maxHp;
            }

            p.target=null;
            io.to(p.id).emit('target',null);
            io.to(p.id).emit('stats',p);

            setTimeout(()=>{
                m.x=m.homeX;
                m.y=m.homeY;
                m.hp=m.maxHp;
                m.alive=true;
                io.emit('monsters',monsters);
            },15000);
        }
    }

    for (const m of Object.values(monsters)) {

        if (!m.alive) continue;

        const nearby=Object.values(players)
            .filter(p=>distance(p,m)<=5 &&
                       Math.abs(p.x-m.homeX)+Math.abs(p.y-m.homeY)<=10)
            .sort((a,b)=>distance(a,m)-distance(b,m));

        const p=nearby[0];

        if (!p) {
            if (distance(m,{x:m.homeX,y:m.homeY})>0)
                moveMonster(m,{x:m.homeX,y:m.homeY});
            continue;
        }

        if (distance(p,m)>1) {
            moveMonster(m,p);
            continue;
        }

        const t=types[m.name];
        const damage=randomDamage(t.min,t.max);

        p.hp=Math.max(0,p.hp-damage);

        io.emit('damage',{
            x:p.x,y:p.y,
            amount:damage
        });

        if (p.hp===0) {
            p.hp=p.maxHp;
            p.x=30;
            p.y=30;
            p.target=null;

            io.emit('playerMoved',p);
            io.to(p.id).emit('target',null);
            io.to(p.id).emit('notice',
                'Voce morreu e retornou ao templo.');
        }

        io.to(p.id).emit('stats',p);
    }

    io.emit('monsters',monsters);

},1000);

const PORT = process.env.PORT || 3000;

server.listen(PORT,'0.0.0.0',()=>{
    console.log(
        `World RPG Multiplayer - porta ${PORT}`
    );
});
