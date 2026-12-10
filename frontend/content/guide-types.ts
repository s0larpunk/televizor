// Shape of a comparison guide page rendered by components/GuideArticle.

export type Section = { title: string; body: string[]; pros: string[]; cons: string[] };
export type Guide = {
    metaTitle: string;
    title: string;
    description: string;
    updatedLabel: string;
    disclosure: string;
    lead: string[];
    table: { title: string; headers: string[]; rows: string[][]; note: string };
    prosLabel: string;
    consLabel: string;
    sections: Section[];
    pick: { title: string; items: string[] };
    cta: string;
    faqLink: string;
    sourcesTitle: string;
    sources: { label: string; url: string }[];
    related?: { label: string; path: string }[];
};
