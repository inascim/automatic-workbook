import React from 'react';
import ReactPDF, { renderToBuffer } from '@react-pdf/renderer';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import type { Root, Content, Heading, Paragraph, List, ListItem, Code, Blockquote } from 'mdast';

const { Document, Page, Text, View, StyleSheet } = ReactPDF;

const styles = StyleSheet.create({
  page: { padding: 50, fontFamily: 'Helvetica', fontSize: 11, lineHeight: 1.5 },
  h1: { fontSize: 20, fontWeight: 'bold', marginBottom: 12, marginTop: 16, color: '#1a1a1a' },
  h2: { fontSize: 16, fontWeight: 'bold', marginBottom: 10, marginTop: 14, color: '#1a1a1a' },
  h3: { fontSize: 13, fontWeight: 'bold', marginBottom: 8, marginTop: 12, color: '#333' },
  paragraph: { marginBottom: 8 },
  bold: { fontWeight: 'bold' },
  listItem: { flexDirection: 'row', marginBottom: 4, paddingLeft: 12 },
  listBullet: { width: 16, flexShrink: 0 },
  listContent: { flex: 1 },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: '#2563eb',
    paddingLeft: 12,
    marginVertical: 8,
    backgroundColor: '#eff6ff',
    padding: 10,
  },
  code: {
    fontFamily: 'Courier',
    fontSize: 10,
    backgroundColor: '#f3f4f6',
    padding: 8,
    marginVertical: 6,
  },
});

// Recursively extract plain text from inline nodes
function extractText(nodes: Content[]): string {
  return nodes
    .map(n => {
      if (n.type === 'text') return (n as { type: 'text'; value: string }).value;
      if ('children' in n && Array.isArray(n.children)) return extractText(n.children as Content[]);
      return '';
    })
    .join('');
}

// Check if inline nodes contain any 'strong' nodes
function hasBold(nodes: Content[]): boolean {
  return nodes.some(
    n =>
      n.type === 'strong' ||
      ('children' in n && Array.isArray(n.children) && hasBold(n.children as Content[]))
  );
}

// Render a single markdown AST node to a React PDF element
function renderNode(node: Content, key: string | number): React.ReactElement | null {
  switch (node.type) {
    case 'heading': {
      const h = node as Heading;
      const text = extractText(h.children as Content[]);
      const style = h.depth === 1 ? styles.h1 : h.depth === 2 ? styles.h2 : styles.h3;
      return <Text key={key} style={style}>{text}</Text>;
    }
    case 'paragraph': {
      const p = node as Paragraph;
      const text = extractText(p.children as Content[]);
      const isBold = hasBold(p.children as Content[]);
      return (
        <Text key={key} style={[styles.paragraph, isBold ? styles.bold : {}]}>
          {text}
        </Text>
      );
    }
    case 'list': {
      const l = node as List;
      return (
        <View key={key}>
          {(l.children as ListItem[]).map((item, i) => (
            <View key={i} style={styles.listItem}>
              <Text style={styles.listBullet}>{l.ordered ? `${i + 1}.` : '•'}</Text>
              <Text style={styles.listContent}>
                {extractText(item.children as Content[])}
              </Text>
            </View>
          ))}
        </View>
      );
    }
    case 'blockquote': {
      const bq = node as Blockquote;
      return (
        <View key={key} style={styles.blockquote}>
          <Text>{extractText(bq.children as Content[])}</Text>
        </View>
      );
    }
    case 'code': {
      const c = node as Code;
      return <Text key={key} style={styles.code}>{c.value}</Text>;
    }
    default:
      return null;
  }
}

export async function renderWorkbookPdf(markdownContent: string): Promise<Buffer> {
  const tree = unified().use(remarkParse).parse(markdownContent) as Root;
  const elements = tree.children.map((node, i) => renderNode(node as Content, i)).filter(Boolean);

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        {elements}
      </Page>
    </Document>
  );

  return (await renderToBuffer(doc)) as Buffer;
}
