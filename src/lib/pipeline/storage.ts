import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export interface SavedPaths {
  pdfPath: string;
  docxPath: string;
}

export async function saveJobFiles(
  jobId: string,
  pdfBuffer: Buffer,
  docxBuffer: Buffer
): Promise<SavedPaths> {
  const outputDir = path.resolve(process.env.OUTPUT_DIR ?? './output');
  await mkdir(outputDir, { recursive: true });

  const pdfPath = path.join(outputDir, `${jobId}.pdf`);
  const docxPath = path.join(outputDir, `${jobId}.docx`);

  await writeFile(pdfPath, pdfBuffer);
  await writeFile(docxPath, docxBuffer);

  return { pdfPath, docxPath };
}
