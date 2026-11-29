/**
 * JSON-LD Structured Data component for iLoveShares.
 *
 * Usage: drop <JsonLd schema={...} /> anywhere in a Server Component.
 * Next.js renders it as an inline <script type="application/ld+json"> tag.
 */
export function JsonLd({ schema }: { schema: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint: intentional dangerouslySetInnerHTML for JSON-LD
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
