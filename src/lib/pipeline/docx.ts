import { convertMarkdownToDocx } from '@mohtasham/md-to-docx';

export async function renderWorkbookDocx(markdownContent: string): Promise<Buffer> {
  // convertMarkdownToDocx returns a Blob; convert to Buffer for Node.js file I/O
  const blob = await convertMarkdownToDocx(markdownContent);
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
