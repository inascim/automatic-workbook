import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db/index';
import { jobs } from '@/lib/db/schema';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const format = req.nextUrl.searchParams.get('format') ?? 'pdf';

  if (format !== 'pdf' && format !== 'docx' && format !== 'md') {
    return NextResponse.json({ error: 'Invalid format. Use pdf, docx, or md.' }, { status: 400 });
  }

  const db = getDb();
  const job = await db.query.jobs.findFirst({ where: eq(jobs.id, id) });

  if (!job) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (job.status !== 'DONE') {
    return NextResponse.json({ error: 'Job not complete' }, { status: 409 });
  }

  const filePath = format === 'docx' ? job.docxPath : format === 'md' ? job.mdPath : job.pdfPath;
  if (!filePath) {
    return NextResponse.json({ error: 'File not available' }, { status: 404 });
  }

  let buffer: Buffer;
  try {
    buffer = await readFile(filePath);
  } catch {
    return NextResponse.json({ error: 'File not found on disk' }, { status: 404 });
  }

  const filename = path.basename(filePath);
  const contentType =
    format === 'docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : format === 'md'
      ? 'text/markdown; charset=utf-8'
      : 'application/pdf';

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': String(buffer.length),
    },
  });
}
