/** `<` тэмдэгтийг орлуулснаар хэрэглэгчийн бичсэн текст script-ийг хааж чадахгүй. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
