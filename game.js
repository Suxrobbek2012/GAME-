class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        this.gameState = 'menu';
        this.score = 0;
        this.level = 1;
        this.keys = {};
        
        this.player = new Player(this.canvas.width / 2, this.canvas.height - 100);
        this.bullets = [];
        this.enemies = [];
        this.particles = [];
        this.powerUps = [];
        this.stars = [];
        
        this.lastEnemySpawn = 0;
        this.enemySpawnRate = 2000;
        this.lastPowerUpSpawn = 0;
        this.powerUpSpawnRate = 10000;
        
        this.initEventListeners();
        this.initStars();
        this.gameLoop();
    }
    
    initEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
        document.getElementById('menuBtn').addEventListener('click', () => this.showMenu());
        document.getElementById('instructionsBtn').addEventListener('click', () => this.showInstructions());
        document.getElementById('backBtn').addEventListener('click', () => this.showMenu());
    }
    
    initStars() {
        for (let i = 0; i < 200; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2,
                speed: Math.random() * 0.5 + 0.1
            });
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        document.getElementById('menuScreen').style.display = 'none';
        this.resetGame();
    }
    
    restartGame() {
        this.gameState = 'playing';
        document.getElementById('gameOverScreen').style.display = 'none';
        this.resetGame();
    }
    
    showMenu() {
        this.gameState = 'menu';
        document.getElementById('menuScreen').style.display = 'block';
        document.getElementById('gameOverScreen').style.display = 'none';
        document.getElementById('instructionsScreen').style.display = 'none';
    }
    
    showInstructions() {
        document.getElementById('menuScreen').style.display = 'none';
        document.getElementById('instructionsScreen').style.display = 'block';
    }
    
    resetGame() {
        this.score = 0;
        this.level = 1;
        this.player = new Player(this.canvas.width / 2, this.canvas.height - 100);
        this.bullets = [];
        this.enemies = [];
        this.particles = [];
        this.powerUps = [];
        this.enemySpawnRate = 2000;
        this.updateUI();
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        this.updateStars();
        this.player.update(this.keys);
        
        // Spawn bullets
        if (this.keys['Space'] && this.player.canShoot()) {
            this.bullets.push(new Bullet(this.player.x, this.player.y - 20));
        }
        
        // Spawn enemies
        const now = Date.now();
        if (now - this.lastEnemySpawn > this.enemySpawnRate) {
            this.spawnEnemy();
            this.lastEnemySpawn = now;
        }
        
        // Spawn power-ups
        if (now - this.lastPowerUpSpawn > this.powerUpSpawnRate) {
            this.spawnPowerUp();
            this.lastPowerUpSpawn = now;
        }
        
        // Update bullets
        this.bullets = this.bullets.filter(bullet => {
            bullet.update();
            return bullet.y > -10;
        });
        
        // Update enemies
        this.enemies = this.enemies.filter(enemy => {
            enemy.update();
            return enemy.y < this.canvas.height + 50;
        });
        
        // Update power-ups
        this.powerUps = this.powerUps.filter(powerUp => {
            powerUp.update();
            return powerUp.y < this.canvas.height + 50;
        });
        
        // Update particles
        this.particles = this.particles.filter(particle => {
            particle.update();
            return particle.life > 0;
        });
        
        // Check collisions
        this.checkCollisions();
        
        // Level progression
        if (this.score > this.level * 1000) {
            this.level++;
            this.enemySpawnRate = Math.max(500, this.enemySpawnRate - 200);
            this.updateUI();
        }
    }
    
    updateStars() {
        this.stars.forEach(star => {
            star.y += star.speed;
            if (star.y > this.canvas.height) {
                star.y = 0;
                star.x = Math.random() * this.canvas.width;
            }
        });
    }
    
    spawnEnemy() {
        const x = Math.random() * (this.canvas.width - 60) + 30;
        const type = Math.random() < 0.7 ? 'basic' : 'fast';
        this.enemies.push(new Enemy(x, -50, type));
    }
    
    spawnPowerUp() {
        const x = Math.random() * (this.canvas.width - 40) + 20;
        const types = ['health', 'rapidFire', 'shield'];
        const type = types[Math.floor(Math.random() * types.length)];
        this.powerUps.push(new PowerUp(x, -30, type));
    }
    
    checkCollisions() {
        // Bullet vs Enemy
        this.bullets.forEach((bullet, bulletIndex) => {
            this.enemies.forEach((enemy, enemyIndex) => {
                if (this.isColliding(bullet, enemy)) {
                    this.createExplosion(enemy.x, enemy.y, '#ff6b6b');
                    this.enemies.splice(enemyIndex, 1);
                    this.bullets.splice(bulletIndex, 1);
                    this.score += enemy.points;
                    this.updateUI();
                }
            });
        });
        
        // Player vs Enemy
        this.enemies.forEach((enemy, index) => {
            if (this.isColliding(this.player, enemy)) {
                this.createExplosion(enemy.x, enemy.y, '#ff6b6b');
                this.enemies.splice(index, 1);
                this.player.takeDamage(20);
                this.updateUI();
                
                if (this.player.health <= 0) {
                    this.gameOver();
                }
            }
        });
        
        // Player vs PowerUp
        this.powerUps.forEach((powerUp, index) => {
            if (this.isColliding(this.player, powerUp)) {
                this.applyPowerUp(powerUp.type);
                this.powerUps.splice(index, 1);
            }
        });
    }
    
    isColliding(obj1, obj2) {
        return obj1.x < obj2.x + obj2.width &&
               obj1.x + obj1.width > obj2.x &&
               obj1.y < obj2.y + obj2.height &&
               obj1.y + obj1.height > obj2.y;
    }
    
    createExplosion(x, y, color) {
        for (let i = 0; i < 15; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }
    
    applyPowerUp(type) {
        switch(type) {
            case 'health':
                this.player.health = Math.min(100, this.player.health + 30);
                break;
            case 'rapidFire':
                this.player.rapidFire = true;
                setTimeout(() => this.player.rapidFire = false, 5000);
                break;
            case 'shield':
                this.player.shield = true;
                setTimeout(() => this.player.shield = false, 8000);
                break;
        }
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOverScreen').style.display = 'block';
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('health').textContent = this.player.health;
        document.getElementById('level').textContent = this.level;
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(0, 4, 40, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw stars
        this.stars.forEach(star => {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            this.ctx.fillRect(star.x, star.y, star.size, star.size);
        });
        
        if (this.gameState === 'playing') {
            // Draw player
            this.player.render(this.ctx);
            
            // Draw bullets
            this.bullets.forEach(bullet => bullet.render(this.ctx));
            
            // Draw enemies
            this.enemies.forEach(enemy => enemy.render(this.ctx));
            
            // Draw power-ups
            this.powerUps.forEach(powerUp => powerUp.render(this.ctx));
            
            // Draw particles
            this.particles.forEach(particle => particle.render(this.ctx));
        }
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 50;
        this.height = 50;
        this.speed = 5;
        this.health = 100;
        this.maxHealth = 100;
        this.lastShot = 0;
        this.shootDelay = 200;
        this.rapidFire = false;
        this.shield = false;
    }
    
    update(keys) {
        // Movement
        if (keys['KeyA'] || keys['ArrowLeft']) this.x -= this.speed;
        if (keys['KeyD'] || keys['ArrowRight']) this.x += this.speed;
        if (keys['KeyW'] || keys['ArrowUp']) this.y -= this.speed;
        if (keys['KeyS'] || keys['ArrowDown']) this.y += this.speed;
        
        // Keep player on screen
        this.x = Math.max(0, Math.min(this.x, window.innerWidth - this.width));
        this.y = Math.max(0, Math.min(this.y, window.innerHeight - this.height));
    }
    
    canShoot() {
        const now = Date.now();
        const delay = this.rapidFire ? 50 : this.shootDelay;
        if (now - this.lastShot > delay) {
            this.lastShot = now;
            return true;
        }
        return false;
    }
    
    takeDamage(amount) {
        if (!this.shield) {
            this.health = Math.max(0, this.health - amount);
        }
    }
    
    render(ctx) {
        ctx.save();
        
        // Shield effect
        if (this.shield) {
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x + this.width/2, this.y + this.height/2, 35, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Player ship
        ctx.fillStyle = '#00ff88';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width/2, this.y);
        ctx.lineTo(this.x, this.y + this.height);
        ctx.lineTo(this.x + this.width/2, this.y + this.height - 10);
        ctx.lineTo(this.x + this.width, this.y + this.height);
        ctx.closePath();
        ctx.fill();
        
        // Health bar
        const barWidth = 50;
        const barHeight = 5;
        const barX = this.x;
        const barY = this.y - 10;
        
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(barX, barY, (this.health / this.maxHealth) * barWidth, barHeight);
        
        ctx.restore();
    }
}

class Bullet {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 4;
        this.height = 10;
        this.speed = 10;
    }
    
    update() {
        this.y -= this.speed;
    }
    
    render(ctx) {
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
}

class Enemy {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 40;
        this.type = type;
        this.speed = type === 'fast' ? 4 : 2;
        this.points = type === 'fast' ? 20 : 10;
        this.health = type === 'fast' ? 1 : 2;
    }
    
    update() {
        this.y += this.speed;
    }
    
    render(ctx) {
        ctx.fillStyle = this.type === 'fast' ? '#ff6b6b' : '#ff4444';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width/2, this.y + this.height);
        ctx.lineTo(this.x, this.y);
        ctx.lineTo(this.x + this.width/2, this.y + 10);
        ctx.lineTo(this.x + this.width, this.y);
        ctx.closePath();
        ctx.fill();
    }
}

class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.type = type;
        this.speed = 2;
    }
    
    update() {
        this.y += this.speed;
    }
    
    render(ctx) {
        const colors = {
            health: '#00ff00',
            rapidFire: '#ffff00',
            shield: '#00ffff'
        };
        
        ctx.fillStyle = colors[this.type];
        ctx.beginPath();
        ctx.arc(this.x + this.width/2, this.y + this.height/2, 15, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(this.type.charAt(0).toUpperCase(), this.x + this.width/2, this.y + this.height/2 + 4);
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8;
        this.size = Math.random() * 4 + 2;
        this.life = 30;
        this.maxLife = 30;
        this.color = color;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        this.size *= 0.98;
    }
    
    render(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.fillStyle = this.color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    new Game();
});

// Handle window resize
window.addEventListener('resize', () => {
    const canvas = document.getElementById('gameCanvas');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});
