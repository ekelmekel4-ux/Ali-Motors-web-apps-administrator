import React, { useEffect, useRef } from 'react';

interface Gear3DProps {
  speed?: number;
  color?: string;
  nodeColor?: string;
  size?: number;
}

export default function Gear3D({ 
  speed = 1, 
  color = 'rgba(239, 68, 68, 0.25)', 
  nodeColor = 'rgba(220, 38, 38, 0.4)',
  size = 1
}: Gear3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const resizeObserver = new ResizeObserver(() => {
      if (canvas) {
        width = canvas.width = canvas.offsetWidth;
        height = canvas.height = canvas.offsetHeight;
      }
    });
    resizeObserver.observe(canvas);

    interface Point3D {
      x: number;
      y: number;
      z: number;
    }

    const points: Point3D[] = [];
    const teeth = 12;
    const innerRadius = 50 * size;
    const outerRadius = 75 * size;
    const depth = 20 * size;

    for (let zVal of [-depth / 2, depth / 2]) {
      for (let i = 0; i < teeth * 2; i++) {
        const angle = (i * Math.PI) / teeth;
        const isOuter = i % 2 === 0;
        const r = isOuter ? outerRadius : innerRadius;
        points.push({
          x: Math.cos(angle) * r,
          y: Math.sin(angle) * r,
          z: zVal,
        });
      }
    }

    const lines: [number, number][] = [];
    const pointsPerRing = teeth * 2;

    for (let i = 0; i < pointsPerRing; i++) {
      lines.push([i, (i + 1) % pointsPerRing]);
    }
    for (let i = 0; i < pointsPerRing; i++) {
      lines.push([
        pointsPerRing + i,
        pointsPerRing + ((i + 1) % pointsPerRing),
      ]);
    }
    for (let i = 0; i < pointsPerRing; i++) {
      lines.push([i, pointsPerRing + i]);
    }

    let rotX = 0.5;
    let rotY = 0.5;
    let rotZ = 0.2;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      rotX += 0.005 * speed;
      rotY += 0.007 * speed;
      rotZ += 0.003 * speed;

      const cx = width / 2;
      const cy = height / 2;
      const fov = 400;

      const projectedPoints: { x: number; y: number }[] = [];

      points.forEach((pt) => {
        let y1 = pt.y * Math.cos(rotX) - pt.z * Math.sin(rotX);
        let z1 = pt.y * Math.sin(rotX) + pt.z * Math.cos(rotX);

        let x2 = pt.x * Math.cos(rotY) - z1 * Math.sin(rotY);
        let z2 = pt.x * Math.sin(rotY) + z1 * Math.cos(rotY);

        let x3 = x2 * Math.cos(rotZ) - y1 * Math.sin(rotZ);
        let y3 = x2 * Math.sin(rotZ) + y1 * Math.cos(rotZ);

        const distance = 250;
        const zDepth = z2 + distance;

        const scaleProj = fov / zDepth;
        const x2d = cx + x3 * scaleProj;
        const y2d = cy + y3 * scaleProj;

        projectedPoints.push({ x: x2d, y: y2d });
      });

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;

      lines.forEach(([start, end]) => {
        const p1 = projectedPoints[start];
        const p2 = projectedPoints[end];

        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      });

      ctx.fillStyle = nodeColor;
      projectedPoints.forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [speed, color, nodeColor, size]);

  return <canvas ref={canvasRef} className="w-full h-full pointer-events-none" />;
}
