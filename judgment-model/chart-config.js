/**
 * chart-config.js
 * Chart.js 雷达图配置 & 渲染
 */

let radarChartInstance = null;

function renderRadarChart(scores) {
  const canvas = document.getElementById('radar-chart');
  if (!canvas) return;

  const labels = THEORIES.map(t => t.name);
  const data = THEORIES.map(t => scores[t.id] || 50);
  const colors = THEORIES.map(t => t.color);

  // 销毁旧实例
  if (radarChartInstance) {
    radarChartInstance.destroy();
    radarChartInstance = null;
  }

  const ctx = canvas.getContext('2d');

  // 创建渐变填充
  const gradient = ctx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, 0,
    canvas.width / 2, canvas.height / 2, canvas.width / 2
  );
  gradient.addColorStop(0, 'rgba(124, 111, 247, 0.35)');
  gradient.addColorStop(1, 'rgba(91, 141, 239, 0.05)');

  radarChartInstance = new Chart(ctx, {
    type: 'radar',
    data: {
      labels,
      datasets: [{
        label: '综合得分',
        data,
        backgroundColor: gradient,
        borderColor: 'rgba(124, 111, 247, 0.9)',
        borderWidth: 2,
        pointBackgroundColor: colors,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 9,
        pointHoverBackgroundColor: colors,
        pointHoverBorderColor: '#fff',
        pointHoverBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      animation: {
        duration: 1000,
        easing: 'easeInOutQuart'
      },
      scales: {
        r: {
          min: 0,
          max: 100,
          beginAtZero: true,
          ticks: {
            stepSize: 25,
            color: 'rgba(160, 168, 200, 0.6)',
            backdropColor: 'transparent',
            font: { size: 10 }
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.08)',
            circular: false
          },
          angleLines: {
            color: 'rgba(255, 255, 255, 0.08)'
          },
          pointLabels: {
            color: 'rgba(240, 242, 255, 0.85)',
            font: {
              size: 11,
              family: "'Noto Sans SC', 'Noto Sans', sans-serif"
            },
            callback: (label) => {
              // 如果标签太长则截断
              return label.length > 8 ? label.substring(0, 7) + '…' : label;
            }
          }
        }
      },
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: 'rgba(13, 14, 26, 0.95)',
          borderColor: 'rgba(124, 111, 247, 0.4)',
          borderWidth: 1,
          titleColor: '#F0F2FF',
          bodyColor: '#A0A8C8',
          padding: 12,
          callbacks: {
            label: (context) => {
              const score = context.parsed.r;
              const level = score >= 65 ? '良好' : score >= 40 ? '一般' : '需关注';
              return ` ${score}/100  (${level})`;
            }
          }
        }
      }
    }
  });

  // 绘制分数环
  renderScoreRing(scores);
}

function renderScoreRing(scores) {
  const avgScore = Math.round(
    Object.values(scores).reduce((s, v) => s + v, 0) / Object.values(scores).length
  );

  const ring = document.getElementById('score-ring');
  if (!ring) return;

  const circumference = 2 * Math.PI * 54; // r=54
  const offset = circumference - (avgScore / 100) * circumference;

  const circle = ring.querySelector('.ring-progress');
  if (circle) {
    circle.style.strokeDasharray = circumference;
    circle.style.strokeDashoffset = circumference;

    // 动画
    setTimeout(() => {
      circle.style.transition = 'stroke-dashoffset 1.2s ease-in-out';
      circle.style.strokeDashoffset = offset;
    }, 400);

    // 颜色
    const color = avgScore >= 65 ? '#34D399' : avgScore >= 40 ? '#FBBF24' : '#F87171';
    circle.style.stroke = color;
  }

  const scoreText = ring.querySelector('.ring-score');
  if (scoreText) {
    // 数字动画
    let current = 0;
    const step = avgScore / 60;
    const timer = setInterval(() => {
      current = Math.min(current + step, avgScore);
      scoreText.textContent = Math.round(current);
      if (current >= avgScore) clearInterval(timer);
    }, 16);
  }
}
