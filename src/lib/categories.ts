// Preset category structure shared by admin dropdowns.
// Slug = top-level category (becomes /[slug] URL).
// Subcategory = display label (campaigns.category_name).

export const CATEGORY_OPTIONS = [
  {
    slug: "health",
    label: "Health",
    subcategories: ["Wellness", "Fitness", "Nutrition", "Mental Health", "Telehealth"],
  },
  {
    slug: "insurance",
    label: "Insurance",
    subcategories: ["Life Insurance", "Auto Insurance", "Health Insurance", "Home Insurance", "Pet Insurance"],
  },
  {
    slug: "home",
    label: "Home",
    subcategories: ["Solar", "Security", "Cleaning", "Renovation", "Smart Home"],
  },
  {
    slug: "shopping",
    label: "Shopping",
    subcategories: ["Fashion", "Electronics", "Home Goods", "Beauty", "Deals"],
  },
  {
    slug: "finance",
    label: "Finance",
    subcategories: ["Credit Cards", "Loans", "Investing", "Banking", "Crypto"],
  },
  {
    slug: "entertainment",
    label: "Entertainment",
    subcategories: ["Streaming", "Gaming", "Music", "Books", "Events"],
  },
  {
    slug: "travel",
    label: "Travel",
    subcategories: ["Flights", "Hotels", "Cruises", "Car Rental", "Tours"],
  },
  {
    slug: "tech",
    label: "Tech",
    subcategories: ["SaaS", "Hardware", "AI Tools", "Hosting", "VPN"],
  },
  {
    slug: "education",
    label: "Education",
    subcategories: ["Online Courses", "Tutoring", "Languages", "Certifications", "Kids"],
  },
  {
    slug: "automotive",
    label: "Automotive",
    subcategories: ["EVs", "Auto Insurance", "Maintenance", "Accessories", "Leasing"],
  },
] as const;

export type CategorySlug = typeof CATEGORY_OPTIONS[number]["slug"];
