"use client";

import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  alpha: number;
  baseAlpha: number;
  color: string;
  symbol?: string;
  pulseSpeed: number;
  pulsePhase: number;
  isOrbit?: boolean;
  orbitRadius?: number;
  orbitAngle?: number;
  orbitSpeed?: number;
}

export function CosmicChemBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    // Respect user's motion preference
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Track mouse position smoothly
    const mouse = {
      x: -1000,
      y: -1000,
      radius: 160,
      active: false,
    };

    let mouseTimeout: ReturnType<typeof setTimeout>;

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      clearTimeout(mouseTimeout);
      mouseTimeout = setTimeout(() => {
        mouse.active = false;
      }, 3000);
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.x = -1000;
      mouse.y = -1000;
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    // Palette: Neon Teal, Purple, Cyan, Amber, Neon Pink
    const colors = [
      "rgba(0, 245, 212, ",   // Teal (#00F5D4)
      "rgba(139, 92, 246, ",  // Purple (#8B5CF6)
      "rgba(56, 189, 248, ",  // Cyan (#38BDF8)
      "rgba(255, 42, 133, ",  // Pink (#FF2A85)
      "rgba(245, 158, 11, ",  // Amber (#F59E0B)
    ];

    const symbols = ["⚛", "⬡", "⌬", "e⁻", "H⁺", "OH⁻", "⚡", "○", "✦"];

    const particles: Particle[] = [];
    const count = Math.min(36, Math.floor((width * height) / 36000));

    for (let i = 0; i < count; i++) {
      const baseAlpha = Math.random() * 0.35 + 0.15;
      const isOrbitCenter = i < 4;

      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: isOrbitCenter ? Math.random() * 2 + 2.5 : Math.random() * 2 + 1,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        alpha: baseAlpha,
        baseAlpha,
        color: colors[Math.floor(Math.random() * colors.length)],
        symbol: Math.random() > 0.4 ? symbols[Math.floor(Math.random() * symbols.length)] : undefined,
        pulseSpeed: 0.02 + Math.random() * 0.02,
        pulsePhase: Math.random() * Math.PI * 2,
        isOrbit: isOrbitCenter,
        orbitRadius: 18 + Math.random() * 14,
        orbitAngle: Math.random() * Math.PI * 2,
        orbitSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.015 + Math.random() * 0.02),
      });
    }

    let time = 0;

    const render = () => {
      time += 0.02;
      ctx.clearRect(0, 0, width, height);

      // 1. Interactive Cursor Nebula Glow
      if (mouse.active && mouse.x > 0 && mouse.y > 0) {
        const mouseGlow = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, mouse.radius);
        mouseGlow.addColorStop(0, "rgba(0, 245, 212, 0.06)");
        mouseGlow.addColorStop(0.5, "rgba(139, 92, 246, 0.03)");
        mouseGlow.addColorStop(1, "rgba(10, 15, 29, 0)");
        ctx.fillStyle = mouseGlow;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, mouse.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Draw connecting chemical bonds between nearby particles
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 135) {
            const lineAlpha = (1 - dist / 135) * 0.14;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(0, 245, 212, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        // Connection to interactive mouse cursor
        if (mouse.active) {
          const mdx = particles[i].x - mouse.x;
          const mdy = particles[i].y - mouse.y;
          const mdist = Math.sqrt(mdx * mdx + mdy * mdy);

          if (mdist < mouse.radius) {
            const mAlpha = (1 - mdist / mouse.radius) * 0.22;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(0, 245, 212, ${mAlpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();

            // Slight gentle gravitational attraction towards mouse
            particles[i].vx -= (mdx / mdist) * 0.015;
            particles[i].vy -= (mdy / mdist) * 0.015;
          }
        }
      }

      // 3. Render Particles, Chemical Symbols & Orbiting Electrons
      particles.forEach((p) => {
        // Friction / speed limit
        p.vx = Math.max(-0.6, Math.min(0.6, p.vx));
        p.vy = Math.max(-0.6, Math.min(0.6, p.vy));

        p.x += p.vx;
        p.y += p.vy;

        // Wrap edges smoothly
        if (p.x < -30) p.x = width + 30;
        if (p.x > width + 30) p.x = -30;
        if (p.y < -30) p.y = height + 30;
        if (p.y > height + 30) p.y = -30;

        // Subtle pulsing opacity
        p.pulsePhase += p.pulseSpeed;
        const currentAlpha = p.baseAlpha + Math.sin(p.pulsePhase) * 0.08;

        if (p.symbol) {
          ctx.font = `${Math.floor(p.radius * 5 + 9)}px var(--font-sans), system-ui, sans-serif`;
          ctx.fillStyle = `${p.color}${Math.max(0.1, currentAlpha)})`;
          ctx.fillText(p.symbol, p.x, p.y);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = `${p.color}${Math.max(0.1, currentAlpha)})`;
          ctx.shadowBlur = 10;
          ctx.shadowColor = `${p.color}0.6)`;
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Orbiting electron for special atom centers
        if (p.isOrbit && p.orbitRadius && p.orbitAngle !== undefined && p.orbitSpeed !== undefined) {
          p.orbitAngle += p.orbitSpeed;
          const ox = p.x + Math.cos(p.orbitAngle) * p.orbitRadius;
          const oy = p.y + Math.sin(p.orbitAngle) * (p.orbitRadius * 0.5); // Elliptical orbit

          // Draw faint orbit trajectory ellipse
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.orbitRadius, p.orbitRadius * 0.5, p.pulsePhase * 0.2, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(0, 245, 212, 0.07)";
          ctx.lineWidth = 0.6;
          ctx.stroke();

          // Draw orbiting electron point
          ctx.beginPath();
          ctx.arc(ox, oy, 1.4, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(0, 245, 212, 0.75)";
          ctx.shadowBlur = 6;
          ctx.shadowColor = "rgba(0, 245, 212, 0.9)";
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      animId = requestAnimationFrame(render);
    };

    // Pause animation when tab is inactive to save battery
    const handleVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(animId);
      } else {
        animId = requestAnimationFrame(render);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearTimeout(mouseTimeout);
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none">
      {/* 1. Ambient Glowing Nebula Gradients tinh tế, không chói */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#00F5D4]/5 rounded-full blur-[140px]" />
      <div className="absolute top-1/3 -right-40 w-[520px] h-[520px] bg-purple-600/5 rounded-full blur-[160px]" />
      <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-cyan-600/5 rounded-full blur-[140px]" />

      {/* 2. Floating Particle & Chemical Bonds Canvas (dịu mắt, êm ái) */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block opacity-35"
      />
    </div>
  );
}
