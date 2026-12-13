export type Block =
  | string
  | { list: string[] }
  | { note: string }
  | { links: { label: string; href: string }[] };

export type Section = { id: string; title: string; body: Block[] };

export type LegalDoc = { title: string; intro?: string; sections: Section[] };
