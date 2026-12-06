import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

const options = {
  pixelRatio: 2,
  cacheBust: true,
  filter: (n) => !(n.classList && n.classList.contains('no-export')),
};

export const nodeToPng = (node) => toPng(node, options);

export async function downloadPng(node, name) {
  const url = await nodeToPng(node);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.png`;
  a.click();
}

export async function downloadPdf(node, w, h, name) {
  const url = await nodeToPng(node);
  const pdf = new jsPDF({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'px', format: [w, h], hotfixes: ['px_scaling'] });
  pdf.addImage(url, 'PNG', 0, 0, w, h);
  pdf.save(`${name}.pdf`);
}
