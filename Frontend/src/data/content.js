// Minimal structural defaults & UI labels for CODEXplus.
// All dynamic business content (services, projects, team, reviews, posts, FAQs, pricing, policies)
// is controlled exclusively from the Admin CMS Studio (/api/cms) with zero fake placeholder data.

export const brand = {
  name: 'CODEXplus',
  siteName: 'CODEXplus',
  wordmark: 'CODEXplus',
  tagline: '',
  headerBadge: '',
  email: 'info@codexplus.site',
  primaryEmail: 'info@codexplus.site',
  phone: '+92-325-3315524',
  whatsapp: '+923253315524',
  slaResponse: 'We reply within 1 hour on business days',
  city: 'Karachi, Sindh, Pakistan',
  address: 'R-591, F.B Area Block 20, Karachi, Sindh, Pakistan',
  logoUrl: '/logo.webp',
  copyright: '',
  socials: []
};

export const hero = {
  locationTagline: '',
  wordmark: 'CODEXplus',
  headline: '',
  titleLine1: '',
  titleHighlight: '',
  titleLine2: '',
  subtitle: '',
  searchLabel: 'Core capabilities',
  pills: [],
  availabilityText: 'Available for new projects • ',
  availabilityHref: '#contact-form'
};

export const nav = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Work', href: '#work' },
  { label: 'Team', href: '#team' },
  { label: 'Journal', href: '#journal' }
];

export const searches = [];

export const about = {
  sectionBadge: 'Who we are',
  leadLabel: '',
  statement: '',
  founder: {
    name: '',
    role: '',
    avatar: ''
  },
  story: '',
  goal: '',
  stats: []
};

export const marqueeLines = [];

export const primaryMarquee = {
  row1: [],
  row2: [],
  speed: 60
};

export const services = [];

export const projects = [];

export const faqs = [];

export const team = [];

export const testimonials = [];

export const posts = [];

export const partners = [];

export const pricing = {
  sectionBadge: 'Commercial Plans',
  title: 'Engagement Models & Retainers',
  subtitle: '',
  tiers: []
};

export const paymentPolicy = {
  title: 'Commercial & Payment Policy',
  badge: 'Payment Terms',
  subtitle: '',
  sections: []
};

export const privacyPolicy = {
  title: 'Privacy & Data Security Policy',
  badge: 'Privacy & Security',
  subtitle: '',
  sections: []
};

export const settings = {
  siteTitle: 'CODEXplus | Software House in Karachi – Web, Mobile & AI Development',
  metaDescription: 'CODEXplus is a software house in Karachi, Pakistan building custom web & mobile apps, AI/LLM systems, SaaS/ERP, Arduino/IoT, UI/UX, and SEO/GEO/AEO growth for clients worldwide.',
  favicon: '/favicon.svg',
  accentColor: '#E1DCC9',
  analyticsId: '',
  copyright: '',
  maintenanceMode: false
};

// Brand palette — editable in Admin > Theme Colors
export const theme = {
  black: '#000000',
  dark: '#1F150C',
  bronze: '#412D15',
  cream: '#E1DCC9'
};

// Every fixed heading, button and label on the site — editable in Admin > Site Text & Labels
export const labels = {
  headerCta: 'Start a project',
  aboutStoryTitle: 'Our story',
  aboutGoalTitle: 'Our goal',
  servicesTitle: 'Our services',
  projectsTitle: 'Recent projects',
  projectsIntro: 'Selected work engineered and shipped for our clients.',
  projectsCtaSmall: 'Have something in mind?',
  projectsCtaBig: 'Let’s build it',
  projectsSwipeHint: 'Swipe to explore →',
  faqTitle: 'Questions, answered',
  faqFormTitle: 'Tell us about your project',
  faqFormButton: 'Send details',
  faqFormSending: 'Sending...',
  faqFormService: 'Project Consultation (Website Form)',
  teamTitle: 'The people behind the work',
  testimonialsRing: 'Trusted by founders • Trusted by founders • ',
  journalTitle: 'Latest from the studio',
  journalCta: 'Read latest',
  footerTitle: 'Want to start?',
  footerBadge: 'Say hello • Say hello • ',
  footerContactTitle: 'Contact',
  footerExploreTitle: 'Explore',
  footerNewsletterTitle: 'Newsletter',
  footerNewsletterText: 'Keep up with our latest work and ideas.',
  footerNewsletterThanks: 'You’re subscribed.'
};
