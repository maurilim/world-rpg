const TILE = 32;
const SIZE = 60;
const blocked = new Set();

let player;
let socket;
let myName;
let myHealth;
const otherPlayers = {};
const monsterSprites = {};
let selectedMonster = null;
let monsterData = {};
let currentStats = {hp:150,maxHp:150};
let cursors;
let keys;
let scene;
let moving = false;
let px = 30;
let py = 30;

const config = {
    type: Phaser.AUTO,
    parent: 'game',
    width: 760,
    height: 560,
    pixelArt: true,
    backgroundColor: '#34582b',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: { create, update }
};

new Phaser.Game(config);

function create() {
    scene = this;
    const map = this.add.graphics();

    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {

            const a = x * TILE;
            const b = y * TILE;

            const path = x === 30 || x === 31 ||
                         y === 30 || y === 31;

            const water =
                Math.pow(x - 42, 2) +
                Math.pow(y - 20, 2) < 48;

            if (water) {
                map.fillStyle(0x286b92);
                map.fillRect(a, b, TILE, TILE);
                map.lineStyle(1, 0x4893b5);
                map.lineBetween(a+5,b+12,a+20,b+12);
                blocked.add(`${x},${y}`);
            } else if (path) {
                map.fillStyle(0xa18a5c);
                map.fillRect(a, b, TILE, TILE);
            } else {
                const colors = [
                    0x426b30,
                    0x456e32,
                    0x3e652e
                ];
                map.fillStyle(
                    colors[(x*7+y*3)%3]
                );
                map.fillRect(a,b,TILE,TILE);

                map.fillStyle(0x63823b);
                map.fillRect(a+8,b+18,3,5);
            }

            if (!path && !water &&
                (x*13+y*17)%11 === 0) {

                map.fillStyle(0x62452b);
                map.fillRect(a+13,b+17,6,14);

                map.fillStyle(0x244b23);
                map.fillCircle(a+16,b+12,14);

                map.fillStyle(0x397336);
                map.fillCircle(a+13,b+9,10);

                blocked.add(`${x},${y}`);
            }
        }
    }

    const g = this.make.graphics({add:false});

    // Botas
    g.fillStyle(0x332c27);
    g.fillRect(8,25,7,6);
    g.fillRect(17,25,7,6);

    // Armadura
    g.fillStyle(0x7d8790);
    g.fillRect(7,12,18,14);

    // Cabeça
    g.fillStyle(0xe5b382);
    g.fillRect(10,3,12,11);

    // Cabelo
    g.fillStyle(0x62402a);
    g.fillRect(9,1,14,5);

    // Espada
    g.fillStyle(0xd8dce0);
    g.fillRect(26,10,3,17);

    // Escudo
    g.fillStyle(0x87532f);
    g.fillRect(2,14,7,12);

    g.generateTexture('hero',32,32);
    g.destroy();

    player = this.add.image(
        px*TILE+16,
        py*TILE+16,
        'hero'
    );

    this.cameras.main.setBounds(
        0,0,SIZE*TILE,SIZE*TILE
    );

    this.cameras.main.startFollow(
        player,true,0.15,0.15
    );

    setupMultiplayer();

    cursors = this.input.keyboard.createCursorKeys();

    keys = this.input.keyboard.addKeys('W,A,S,D');

    const directions = {
        up: [0,-1],
        down: [0,1],
        left: [-1,0],
        right: [1,0]
    };

    document.querySelectorAll('[data-dir]')
        .forEach(button => {
            button.addEventListener('click', () => {
                const d = directions[button.dataset.dir];
                move(d[0],d[1]);
            });
        });
}

function move(dx,dy) {
    if (moving || !socket || !socket.connected)
        return;

    socket.emit('move', {dx,dy});
}

function setupMultiplayer() {

    socket = io();

    socket.on('monsters', renderMonsters);

    socket.on('target', id => {
        selectedMonster=id;
        renderMonsters(monsterData);

        document.getElementById('target')
            .textContent = 'Alvo: '+
            (monsterData[id]?.name || 'nenhum');
    });

    socket.on('stats', p => {
        currentStats=p;

        document.getElementById('level')
            .textContent='Level: '+p.level;

        document.getElementById('xp')
            .textContent='XP: '+p.xp+' / '+(p.level*50);

        document.getElementById('gold')
            .textContent='Gold: '+p.gold;

        document.getElementById('hp')
            .textContent='Vida: '+p.hp+' / '+p.maxHp;

        document.querySelector('.hp')
            .style.width=(p.hp/p.maxHp*100)+'%';
    });

    socket.on('notice', message => {
        document.getElementById('notice')
            .textContent=message;
    });

    socket.on('damage', d => {

        const text=scene.add.text(
            d.x*TILE+16,
            d.y*TILE,
            '-'+d.amount,{
                fontSize:'17px',
                color:'#ff5555',
                stroke:'#000000',
                strokeThickness:3
            }
        ).setOrigin(0.5).setDepth(20);

        scene.tweens.add({
            targets:text,
            y:text.y-35,
            alpha:0,
            duration:850,
            onComplete:()=>text.destroy()
        });
    });

    myName = scene.add.text(0,-27,'', {
        fontSize: '12px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3
    }).setOrigin(0.5);

    myHealth = scene.add.rectangle(
        0,-19,28,4,0x44cc44
    );

    socket.on('currentPlayers', players => {

        Object.keys(otherPlayers).forEach(id => {
            otherPlayers[id].container.destroy();
            delete otherPlayers[id];
        });

        Object.values(players).forEach(p => {

            if (p.id === socket.id) {
                px = p.x;
                py = p.y;

                scene.tweens.killTweensOf(player);
                moving = false;

                player.setPosition(
                    px*TILE+16,
                    py*TILE+16
                );

                myName.setText(p.name);
            } else {
                addOtherPlayer(p);
            }
        });
    });

    socket.on('newPlayer', addOtherPlayer);

    socket.on('playerMoved', p => {

        if (p.id === socket.id) {

            px = p.x;
            py = p.y;
            moving = true;

            scene.tweens.killTweensOf(player);

            scene.tweens.add({
                targets: player,
                x: px*TILE+16,
                y: py*TILE+16,
                duration: 150,
                onComplete: () => {
                    moving = false;
                }
            });

        } else {

            const other = otherPlayers[p.id];

            if (!other) return;

            scene.tweens.killTweensOf(
                other.container
            );

            scene.tweens.add({
                targets: other.container,
                x: p.x*TILE+16,
                y: p.y*TILE+16,
                duration: 150
            });
        }
    });

    socket.on('playerLeft', id => {
        if (otherPlayers[id]) {
            otherPlayers[id].container.destroy();
            delete otherPlayers[id];
        }
    });

    socket.on('onlineCount', count => {
        document.getElementById('online')
            .textContent = 'Online: '+count;
    });

    socket.on('disconnect', () => {
        document.getElementById('online')
            .textContent = 'Desconectado';
    });
}

function addOtherPlayer(p) {

    if (otherPlayers[p.id]) return;

    const sprite = scene.add.image(
        0,0,'hero'
    ).setTint(0x99bbff);

    const name = scene.add.text(
        0,-27,p.name,{
            fontSize:'12px',
            color:'#ffffff',
            stroke:'#000000',
            strokeThickness:3
        }
    ).setOrigin(0.5);

    const health = scene.add.rectangle(
        0,-19,28,4,0x44cc44
    );

    const container = scene.add.container(
        p.x*TILE+16,
        p.y*TILE+16,
        [sprite,name,health]
    );

    otherPlayers[p.id] = {container};
}

function update() {

    if (player && myName && myHealth) {
        myName.setPosition(
            player.x,player.y-27
        );
        myHealth.setScale(
            currentStats.hp/currentStats.maxHp,1
        );
        myHealth.setPosition(
            player.x,player.y-19
        );
    }

    if (moving) return;

    if (cursors.left.isDown || keys.A.isDown)
        move(-1,0);
    else if (cursors.right.isDown || keys.D.isDown)
        move(1,0);
    else if (cursors.up.isDown || keys.W.isDown)
        move(0,-1);
    else if (cursors.down.isDown || keys.S.isDown)
        move(0,1);
}


function renderMonsters(data) {

    monsterData=data;

    Object.values(data).forEach(m=>{

        let obj=monsterSprites[m.id];

        if (!m.alive) {
            if (obj) {
                obj.destroy();
                delete monsterSprites[m.id];
            }
            return;
        }

        if (!obj) {

            const body=scene.add.graphics();

            const name=scene.add.text(
                0,-27,m.name,{
                    fontSize:'12px',
                    color:'#ffffff',
                    stroke:'#000000',
                    strokeThickness:3
                }
            ).setOrigin(0.5);

            obj=scene.add.container(
                m.x*TILE+16,
                m.y*TILE+16,
                [body,name]
            ).setDepth(5);

            obj.bodyGraphic=body;

            obj.setSize(32,32);
            obj.setInteractive();

            obj.on('pointerdown',()=>{
                socket.emit('attackMonster',m.id);
            });

            monsterSprites[m.id]=obj;
        }

        obj.setPosition(
            m.x*TILE+16,
            m.y*TILE+16
        );

        const g=obj.bodyGraphic;
        g.clear();

        if (m.name==='Rat') {
            g.fillStyle(0x806044);
            g.fillEllipse(0,5,25,16);
            g.fillCircle(9,0,7);
            g.fillCircle(6,-6,4);
            g.fillStyle(0xff3333);
            g.fillCircle(12,-2,2);
            g.lineStyle(3,0x9e795e);
            g.lineBetween(-11,7,-17,13);

        } else if (m.name==='Orc') {
            g.fillStyle(0x507e32);
            g.fillRect(-10,-13,20,13);
            g.fillStyle(0x63442b);
            g.fillRect(-12,0,24,15);
            g.fillStyle(0x507e32);
            g.fillRect(-15,0,6,12);
            g.fillRect(9,0,6,12);
            g.fillStyle(0xffffff);
            g.fillRect(-7,-8,4,3);
            g.fillRect(3,-8,4,3);

        } else {
            g.fillStyle(0xe2dfcb);
            g.fillRect(-9,-14,18,13);
            g.fillRect(-2,0,4,14);
            g.fillRect(-10,2,20,3);
            g.fillRect(-8,7,16,3);
            g.fillRect(-8,13,5,5);
            g.fillRect(3,13,5,5);
            g.fillStyle(0x222222);
            g.fillRect(-6,-10,4,4);
            g.fillRect(2,-10,4,4);
        }

        g.fillStyle(0x222222);
        g.fillRect(-15,-20,30,5);

        g.fillStyle(0x44cc44);
        g.fillRect(-15,-20,30*m.hp/m.maxHp,5);

        if (selectedMonster===m.id) {
            g.lineStyle(2,0xff2222);
            g.strokeRect(-16,-16,32,32);
        }
    });
}
