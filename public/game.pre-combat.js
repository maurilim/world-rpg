const TILE = 32;
const SIZE = 60;
const blocked = new Set();

let player;
let socket;
let myName;
let myHealth;
const otherPlayers = {};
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
