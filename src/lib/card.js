// The shareable progress card: a 1200×630 PNG drawn in the browser, in the sash colours.
// It shows only what the learner can back up: readiness counts evidence, and the patches are
// skills marked Demonstrated. Nothing is uploaded; the image is downloaded to their device.

const W = 1200;
const H = 630;
const C = {
  sash: '#1f3d2e',
  deep: '#152b20',
  line: '#335845',
  ink: '#f2f0e8',
  ink2: '#d3ddd5',
  muted: '#a9bcae',
  thread: '#e2b23c',
  twill: '#2e6a4c',
  twillEdge: '#a9cbb6',
};
const FONT = "'Archivo', 'Segoe UI', system-ui, sans-serif";

/** Shorten text with an ellipsis so it fits in maxWidth at the current font. */
function fit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function patch(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = C.twill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = C.thread;
  ctx.stroke();
  ctx.beginPath(); // check mark
  ctx.moveTo(x - r * 0.38, y + r * 0.02);
  ctx.lineTo(x - r * 0.1, y + r * 0.3);
  ctx.lineTo(x + r * 0.4, y - r * 0.28);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.ink;
  ctx.stroke();
}

/** A gold run over a dashed thread, like the site's progress bars. */
function stitchBar(ctx, x, y, width, share) {
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.muted;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.stroke();
  ctx.restore();
  if (share > 0) {
    ctx.save();
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.strokeStyle = C.thread;
    ctx.beginPath();
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + Math.max(8, width * Math.min(1, share)) - 4, y);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Draw the card. data: { name, role, ready, total, skills: string[], url }.
 * Returns the canvas; call canvas.toBlob() to save it.
 */
export async function drawProgressCard(data, canvas = document.createElement('canvas')) {
  if (document.fonts?.load) await Promise.all([document.fonts.load(`800 64px ${FONT}`), document.fonts.load(`500 24px ${FONT}`)]).catch(() => {});
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = C.sash;
  ctx.fillRect(0, 0, W, H);
  // A stitched border inset from the edge, as on a sewn patch.
  ctx.save();
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.thread;
  ctx.globalAlpha = 0.7;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.restore();

  const left = 72;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.thread;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('DevPath', left, 100);

  ctx.fillStyle = C.ink;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(fit(ctx, data.name || 'Learner', W - left * 2), left, 186);

  ctx.fillStyle = C.ink2;
  ctx.font = `500 28px ${FONT}`;
  ctx.fillText(fit(ctx, `Working toward ${data.role}`, W - left * 2), left, 232);

  // Readiness: the number, then the bar.
  ctx.fillStyle = C.ink;
  ctx.font = `800 56px ${FONT}`;
  const count = `${data.ready} of ${data.total}`;
  ctx.fillText(count, left, 326);
  const countWidth = ctx.measureText(count).width;
  ctx.fillStyle = C.ink2;
  ctx.font = `500 24px ${FONT}`;
  ctx.fillText('core requirements backed by evidence', left + countWidth + 18, 322);
  stitchBar(ctx, left, 360, W - left * 2, data.total ? data.ready / data.total : 0);

  // Proven skills as patches, up to two rows.
  const skills = data.skills || [];
  ctx.font = `600 22px ${FONT}`;
  const rowY = [430, 488];
  let x = left;
  let row = 0;
  let shown = 0;
  for (const name of skills) {
    const label = fit(ctx, name, 260);
    const width = 30 + 12 + ctx.measureText(label).width + 36;
    if (x + width > W - left - 110) {
      if (row + 1 >= rowY.length) break; // no room left: "+N more" goes after the last patch
      row += 1;
      x = left;
    }
    patch(ctx, x + 15, rowY[row] - 8, 15);
    ctx.fillStyle = C.ink;
    ctx.fillText(label, x + 42, rowY[row]);
    x += width;
    shown += 1;
  }
  if (!skills.length) {
    ctx.fillStyle = C.muted;
    ctx.fillText('First patch on the way: proven skills appear here.', left, rowY[0]);
  } else if (shown < skills.length) {
    ctx.fillStyle = C.muted;
    ctx.fillText(`+${skills.length - shown} more`, x, rowY[row]);
  }

  ctx.fillStyle = C.muted;
  ctx.font = `500 20px ${FONT}`;
  ctx.fillText(fit(ctx, data.url || '', W - left * 2), left, H - 70);
  return canvas;
}

/** Draw the card and download it as a PNG. */
export async function downloadProgressCard(data, filename = 'devpath-progress.png') {
  const canvas = await drawProgressCard(data);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create the image');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
