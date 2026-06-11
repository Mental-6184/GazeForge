import Matter from 'matter-js';
import type { DifficultyParams, BallState } from '../types';
import { random, pickRandomIndices } from '../utils/math';

const { Engine, Bodies, Body, World, Events } = Matter;

export interface PhysicsEngine {
  engine: Matter.Engine;
  balls: Matter.Body[];
  walls: Matter.Body[];
  step: () => void;
  cleanup: () => void;
}

export function createPhysicsEngine(
  width: number,
  height: number,
  difficulty: DifficultyParams,
  ballRadius: number
): PhysicsEngine {
  const engine = Engine.create({
    gravity: { x: 0, y: 0, scale: 0 },
    positionIterations: 8,
    velocityIterations: 6,
  });

  // Boundary walls at canvas edges
  const wallThickness = 50;
  const walls = [
    Bodies.rectangle(width / 2, -wallThickness / 2, width + wallThickness * 2, wallThickness, { isStatic: true }),
    Bodies.rectangle(width / 2, height + wallThickness / 2, width + wallThickness * 2, wallThickness, { isStatic: true }),
    Bodies.rectangle(-wallThickness / 2, height / 2, wallThickness, height + wallThickness * 2, { isStatic: true }),
    Bodies.rectangle(width + wallThickness / 2, height / 2, wallThickness, height + wallThickness * 2, { isStatic: true }),
  ];

  World.add(engine.world, walls);

  // Create balls
  const balls: Matter.Body[] = [];
  const targetIndices = pickRandomIndices(difficulty.totalBalls, difficulty.targetBalls);
  const padding = ballRadius + 10;

  // Record each ball's initial speed for preservation
  const initialSpeeds: number[] = [];

  for (let i = 0; i < difficulty.totalBalls; i++) {
    let x: number, y: number;
    let attempts = 0;
    do {
      x = random(padding, width - padding);
      y = random(padding, height - padding);
      attempts++;
    } while (
      attempts < 100 &&
      balls.some((b) => {
        const dx = b.position.x - x;
        const dy = b.position.y - y;
        return Math.sqrt(dx * dx + dy * dy) < ballRadius * 3;
      })
    );

    const speed = random(difficulty.speedMin, difficulty.speedMax);
    const angle = random(0, Math.PI * 2);

    const ball = Bodies.circle(x, y, ballRadius, {
      restitution: 1,      // 完全弹性碰撞
      friction: 0,          // 无摩擦
      frictionAir: 0,       // 无空气阻力
      frictionStatic: 0,    // 无静摩擦
      inertia: Infinity,    // 无自转
      inverseInertia: 0,
      label: `ball-${i}`,
    });

    Body.setVelocity(ball, {
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed,
    });

    (ball as any).ballData = {
      id: i,
      isTarget: targetIndices.includes(i),
    };

    initialSpeeds.push(speed);
    balls.push(ball);
  }

  World.add(engine.world, balls);

  // Collision handler for speed variation
  const collisionHandler = (event: Matter.IEventCollision<Matter.Engine>) => {
    if (!difficulty.collisionSpeedChange) return;
    for (const pair of event.pairs) {
      const { bodyA, bodyB } = pair;
      [bodyA, bodyB].forEach((body) => {
        if (body.isStatic) return;
        const vel = body.velocity;
        const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);
        const newSpeed = random(difficulty.speedMin, difficulty.speedMax);
        const factor = speed > 0 ? newSpeed / speed : 1;
        Body.setVelocity(body, {
          x: vel.x * factor,
          y: vel.y * factor,
        });
      });
    }
  };

  Events.on(engine, 'collisionStart', collisionHandler);

  // Speed variation handler
  const speedVariationHandler = () => {
    if (!difficulty.speedVariation) return;
    for (const ball of balls) {
      if (Math.random() < 0.01) {
        const vel = ball.velocity;
        const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);
        const newSpeed = random(difficulty.speedMin, difficulty.speedMax);
        const factor = speed > 0 ? newSpeed / speed : 1;
        Body.setVelocity(ball, {
          x: vel.x * factor,
          y: vel.y * factor,
        });
      }
    }
  };

  Events.on(engine, 'beforeUpdate', speedVariationHandler);

  // Post-step: perfect elastic wall bounce + speed preservation
  // Wall reflection: decompose velocity into normal/tangential components,
  // reverse normal component (perpendicular to wall), keep tangential (parallel).
  // Net force direction = original direction reflected across wall normal.
  const r = ballRadius;
  const minX = r;
  const maxX = width - r;
  const minY = r;
  const maxY = height - r;

  const postStepHandler = () => {
    for (let i = 0; i < balls.length; i++) {
      const ball = balls[i];
      const pos = ball.position;
      const vel = ball.velocity;
      let px = pos.x;
      let py = pos.y;
      let vx = vel.x;
      let vy = vel.y;
      let changed = false;

      // Reflect off each wall independently
      // Top wall: normal = (0, +1), reflect vy if moving upward
      if (py < minY) {
        py = minY;
        if (vy < 0) vy = -vy;
        changed = true;
      }
      // Bottom wall: normal = (0, -1), reflect vy if moving downward
      if (py > maxY) {
        py = maxY;
        if (vy > 0) vy = -vy;
        changed = true;
      }
      // Left wall: normal = (+1, 0), reflect vx if moving leftward
      if (px < minX) {
        px = minX;
        if (vx < 0) vx = -vx;
        changed = true;
      }
      // Right wall: normal = (-1, 0), reflect vx if moving rightward
      if (px > maxX) {
        px = maxX;
        if (vx > 0) vx = -vx;
        changed = true;
      }

      // Preserve initial speed exactly (correct any numerical drift)
      const currentSpeed = Math.sqrt(vx * vx + vy * vy);
      const targetSpeed = initialSpeeds[i];
      if (currentSpeed > 0 && Math.abs(currentSpeed - targetSpeed) > 0.001) {
        const scale = targetSpeed / currentSpeed;
        vx *= scale;
        vy *= scale;
        changed = true;
      }

      if (changed) {
        Body.setPosition(ball, { x: px, y: py });
        Body.setVelocity(ball, { x: vx, y: vy });
      }
    }
  };

  Events.on(engine, 'afterUpdate', postStepHandler);

  // Manual step
  const step = () => {
    Engine.update(engine, 1000 / 60);
  };

  const cleanup = () => {
    Events.off(engine, 'collisionStart', collisionHandler);
    Events.off(engine, 'beforeUpdate', speedVariationHandler);
    Events.off(engine, 'afterUpdate', postStepHandler);
    World.clear(engine.world, false);
    Engine.clear(engine);
  };

  return { engine, balls, walls, step, cleanup };
}

export function getBallStates(physics: PhysicsEngine, ballRadius: number): BallState[] {
  return physics.balls.map((body) => {
    const data = (body as any).ballData;
    return {
      id: data.id,
      x: body.position.x,
      y: body.position.y,
      vx: body.velocity.x,
      vy: body.velocity.y,
      radius: ballRadius,
      isTarget: data.isTarget,
      isSelected: false,
      isRevealed: false,
      revealCorrect: null,
    };
  });
}

export function stopAllBalls(physics: PhysicsEngine) {
  for (const ball of physics.balls) {
    Matter.Body.setVelocity(ball, { x: 0, y: 0 });
  }
}

export function setBallPositions(
  physics: PhysicsEngine,
  positions: { x: number; y: number }[]
) {
  physics.balls.forEach((ball, i) => {
    if (positions[i]) {
      Matter.Body.setPosition(ball, positions[i]);
    }
  });
}

export function applySlowMotion(physics: PhysicsEngine, factor: number) {
  for (const ball of physics.balls) {
    const vel = ball.velocity;
    Matter.Body.setVelocity(ball, {
      x: vel.x * factor,
      y: vel.y * factor,
    });
  }
}
