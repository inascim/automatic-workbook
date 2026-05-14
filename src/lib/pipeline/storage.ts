import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export interface SavedPaths {
  pdfPath: string;
  docxPath: string;
  mdPath: string;
}

export async function saveJobFiles(
  jobId: string,
  pdfBuffer: Buffer,
  docxBuffer: Buffer,
  markdown: string
): Promise<SavedPaths> {
  const outputDir = path.resolve(process.env.OUTPUT_DIR ?? './output');
  await mkdir(outputDir, { recursive: true });

  const pdfPath = path.join(outputDir, `${jobId}.pdf`);
  const docxPath = path.join(outputDir, `${jobId}.docx`);
  const mdPath = path.join(outputDir, `${jobId}.md`);

  await Promise.all([
    writeFile(pdfPath, pdfBuffer),
    writeFile(docxPath, docxBuffer),
    writeFile(mdPath, markdown, 'utf8'),
  ]);

  return { pdfPath, docxPath, mdPath };
}
