import { StreamableFile } from '@nestjs/common';
import type { PrintedPdf } from '../prints/renderer-client';

export const pdfFile = ({ pdf, disposition }: PrintedPdf) =>
  new StreamableFile(pdf, {
    type: 'application/pdf',
    disposition,
    length: pdf.length,
  });
