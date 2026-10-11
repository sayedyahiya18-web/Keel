import { useEffect, useRef } from 'react';

const colors = {
  blue: '#3b82f6',
  purple: '#8b5cf6',
  green: '#22c55e',
  red: '#ef4444',
  orange: '#f97316',
  cyan: '#06b6d4',
  yellow: '#eab308',
};

// Mini sparkline using canvas
export function Sparkline({ data = [], color = '#3b82f6', width = 70, height = 28 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data.length) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const pad = 2;
    const w = width - pad * 2;
    const h = height - pad * 2;

    const points = data.map((v, i) => ({
      x: pad + (i / (data.length - 1)) * w,
      y: pad + h - ((v - min) / range) * h,
    }));

    // Draw line
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw fill
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, height);
    ctx.lineTo(points[0].x, height);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, color + '40');
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    ctx.fill();
  }, [data, color, width, height]);

  return <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />;
}

// Bar chart for metric cards
export function MetricBarChart({ data = [], color = '#3b82f6', width = 80, height = 42 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data.length) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const max = Math.max(...data);
    const barW = Math.floor((width - 4) / data.length) - 2;
    const padLeft = 2;
    const padBottom = 2;

    data.forEach((v, i) => {
      const barH = Math.max(3, ((v / max) * (height - padBottom - 2)));
      const x = padLeft + i * (barW + 2);
      const y = height - padBottom - barH;
      ctx.fillStyle = i === data.length - 1 ? color : color + '55';
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, 2);
      ctx.fill();
    });
  }, [data, color, width, height]);

  return <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />;
}

// Line chart for metric cards
export function MetricLineChart({ data = [], color = '#3b82f6', width = 80, height = 42 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data.length) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const pad = 3;
    const w = width - pad * 2;
    const h = height - pad * 2;

    const points = data.map((v, i) => ({
      x: pad + (i / (data.length - 1)) * w,
      y: pad + h - ((v - min) / range) * h,
    }));

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const cp = { x: (points[i - 1].x + points[i].x) / 2, y: (points[i - 1].y + points[i].y) / 2 };
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, cp.x, cp.y);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [data, color, width, height]);

  return <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />;
}

// DORA Trends multi-line chart
export function DoraTrendsChart({ data, width = '100%', height = 130 }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!data || !data.labels) return;

    const draw = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const dpr = window.devicePixelRatio || 1;
      const W = container.offsetWidth;
      const H = height;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const padL = 32, padR = 32, padT = 10, padB = 30;
      const chartW = W - padL - padR;
      const chartH = H - padT - padB;

      // Grid
      ctx.strokeStyle = 'rgba(30,45,69,0.5)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const y = padT + (chartH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + chartW, y);
        ctx.stroke();
      }

      // Left axis labels
      ctx.fillStyle = '#64748b';
      ctx.font = '9px Inter, sans-serif';
      ctx.textAlign = 'right';
      [40, 30, 20, 10, 0].forEach((v, i) => {
        ctx.fillText(v, padL - 4, padT + (chartH / 4) * i + 3);
      });

      // Right axis labels
      ctx.textAlign = 'left';
      [100, 75, 50, 25, 0].forEach((v, i) => {
        ctx.fillText(v, padL + chartW + 4, padT + (chartH / 4) * i + 3);
      });

      // X axis labels
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      data.labels.forEach((label, i) => {
        const x = padL + (i / (data.labels.length - 1)) * chartW;
        ctx.fillText(label, x, H - 6);
      });

      // Helper: draw line
      const drawLine = (values, maxVal, color, lineWidth = 1.5) => {
        if (!values || !values.length) return;
        const pts = values.map((v, i) => ({
          x: padL + (i / (values.length - 1)) * chartW,
          y: padT + chartH - (v / maxVal) * chartH,
        }));
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        pts.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };

      drawLine(data.deploymentFrequency, 40, '#3b82f6', 1.5);
      drawLine(data.leadTime, 12, '#8b5cf6', 1.5);
      drawLine(data.changeFailureRate, 8, '#ef4444', 1.5);
    };

    draw();
    const ro = new ResizeObserver(draw);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [data, height]);

  return (
    <div ref={containerRef} style={{ width: '100%', height }}>
      <canvas ref={canvasRef} />
    </div>
  );
}

// Donut chart for deployments by environment
export function DonutChart({ data, total }) {
  const canvasRef = useRef(null);
  const size = 110;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const cx = size / 2, cy = size / 2, r = size / 2 - 10, innerR = r - 20;
    const segments = [
      { value: data.Production, color: '#3b82f6' },
      { value: data.Staging, color: '#8b5cf6' },
      { value: data.Preview, color: '#f97316' },
      { value: data.Development, color: '#22c55e' },
    ];
    const totalVal = segments.reduce((s, seg) => s + seg.value, 0);
    let startAngle = -Math.PI / 2;

    segments.forEach(seg => {
      const sliceAngle = (seg.value / totalVal) * 2 * Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      startAngle += sliceAngle;
    });

    // Inner circle (donut hole)
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, 2 * Math.PI);
    ctx.fillStyle = '#131c2e';
    ctx.fill();
  }, [data]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size, display: 'block' }}
    />
  );
}

// Change failure analysis bar chart
export function ChangeFailureChart({ data }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!data || !data.labels) return;

    const draw = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const dpr = window.devicePixelRatio || 1;
      const W = container.offsetWidth;
      const H = 120;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const padL = 24, padR = 8, padT = 8, padB = 22;
      const chartW = W - padL - padR;
      const chartH = H - padT - padB;
      const maxVal = 15;
      const barColors = ['#3b82f6', '#22c55e', '#f97316', '#8b5cf6', '#ef4444'];

      // Y-axis labels
      ctx.fillStyle = '#64748b';
      ctx.font = '9px Inter, sans-serif';
      ctx.textAlign = 'right';
      [15, 10, 5, 0].forEach((v, i) => {
        const y = padT + (chartH / 3) * i;
        ctx.fillText(v, padL - 3, y + 3);
        ctx.strokeStyle = 'rgba(30,45,69,0.4)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + chartW, y);
        ctx.stroke();
      });

      const barGap = chartW / data.labels.length;
      const barW = barGap * 0.5;

      data.labels.forEach((label, i) => {
        const v = data.values[i];
        const barH = (v / maxVal) * chartH;
        const x = padL + i * barGap + (barGap - barW) / 2;
        const y = padT + chartH - barH;

        ctx.fillStyle = barColors[i % barColors.length];
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 2);
        ctx.fill();

        ctx.fillStyle = '#64748b';
        ctx.font = '8.5px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x + barW / 2, H - 6);
      });
    };

    draw();
    const ro = new ResizeObserver(draw);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [data]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: 120 }}>
      <canvas ref={canvasRef} />
    </div>
  );
}

// Score gauge (circular arc)
export function ScoreGauge({ score = 82, delta = 16 }) {
  const canvasRef = useRef(null);
  const size = 90;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const cx = size / 2, cy = size / 2 + 4, r = size / 2 - 8;
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const scoreAngle = startAngle + (score / 100) * (endAngle - startAngle);

    // Background arc
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.strokeStyle = 'rgba(30,45,69,0.8)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Score arc gradient
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, '#22c55e');
    grad.addColorStop(0.5, '#3b82f6');
    grad.addColorStop(1, '#8b5cf6');

    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, scoreAngle);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();
  }, [score]);

  return (
    <div className="score-gauge">
      <canvas ref={canvasRef} style={{ width: size, height: size, display: 'block' }} />
      <div className="score-center">
        <div className="score-number">{score}</div>
        <div className="score-max">/100</div>
        <div className="score-delta">+{delta}%</div>
      </div>
    </div>
  );
}
