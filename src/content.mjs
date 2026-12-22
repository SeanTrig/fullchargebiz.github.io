// Single source of truth for every fact and every line of copy on the site.
// Facts are limited to handoff.md's locked decisions (confirmed by Sean) plus the cited
// Intuit discontinuation date. Anything else is phrased as process, not promise.

export const BUSINESS = {
  legalName: 'Full Charge Business Solutions LLC',
  name: 'Full Charge Business Solutions',
  url: 'https://fullcharge.biz',
  phone: '(424) 290-0157',
  phoneHref: 'tel:+14242900157',
  phoneE164: '+1-424-290-0157',
  email: 'info@fullcharge.biz',
  emailHref: 'mailto:info@fullcharge.biz',
  locality: 'West Hollywood, CA',
  reach: 'West Hollywood, CA · 100% US-Based · Serving Clients Nationwide',
  hours: 'Mon–Fri, 9:00 AM – 5:00 PM PT',
  hoursShort: 'Mon–Fri 9–5 PT',
  afterHours: 'After hours, a principal calls back the same or next business day.',
  since: '2019', // registered and online since 07/2019 (Sean)
};

export const DISCLOSURE =
  'Michelle Triglianos prepares and signs returns as a paid tax preparer. Full Charge Business Solutions LLC does not represent clients before the IRS in audits, appeals, or collections — when representation is needed, we build the reconciled books your CPA, EA, or tax attorney requires.';

export const PRINCIPALS = [
  {
    id: 'michelle',
    name: 'Michelle Triglianos',
    role: 'Co-Founder · Accounting & Tax',
    summary: 'Reads the books underneath the software. When a file looks fine on the dashboard and doesn’t tie out underneath, she finds out why and fixes the structure.',
    points: [
      '30+ years of senior accounting experience',
      'QuickBooks ProAdvisor Program Member',
      'Prepares and signs federal and California returns as a paid tax preparer',
      'Reviews and categorizes the work before it goes back to you',
    ],
  },
  {
    id: 'sean',
    name: 'Sean Triglianos',
    role: 'Co-Founder & CTO · Financial Data & Validation Systems',
    summary: 'Gets the transaction history out of whatever it’s stuck in — PDF statements, old Desktop files, industry software — and checks every line before it reaches QuickBooks.',
    points: [
      'Systems engineer',
      'Extracts data from statements, QuickBooks Desktop, and proprietary industry software',
      'Built the deterministic balance-chain checks every statement runs through',
      'Owns data verification, systems, and tech support on every project',
    ],
  },
];

export const QUOTE_TRACKS = {
  ai: {
    label: 'AI-Accelerated',
    tag: 'Faster turnaround · Lower quote',
    lede: 'AI does the slow parts. Michelle does the accounting.',
    points: [
      'Our AI tooling enhances Michelle’s capabilities, allowing her to spend her hours on judgment instead of data entry.',
      'Michelle scrutinizes all of it. Full human attention across all work done.',
      'Your data: AI training stays off. When you ask, or at offboarding, we delete your working files and tell you what stays in backups or has to be kept by law, and for how long.',
    ],
  },
  human: {
    label: '100% Human-Only',
    tag: 'No AI used on your data · compliance or principle',
    lede: 'We never use AI on your data, for any reason.',
    points: [
      'Michelle does all of the accounting and bookkeeping without AI.',
      'Data work runs on fixed-rule scripts written for your project, not on AI.',
      'For privileged legal files, regulated vendors, and no-AI policies.',
      'Quoted on manual senior accounting scope, agreed before work starts.',
    ],
  },
};

// Services. `say` is the visitor's own sentence; the router uses ROUTER below.
export const TOPICS = [
  { slug: 'qbo-cleanup', n: '01', title: 'Cleanup & Rescue for QuickBooks Online', short: 'File Cleanup',
    say: 'My QuickBooks Online file is wrong.',
    aiNote: 'The legwork goes faster, so Michelle’s hours go to classification and structural repair.',
    humanNote: 'Every review, tie-out, and repair in your file is done without AI.' },
  { slug: 'forensic-reconstruction', n: '02', title: 'Forensic PDF Reconstruction & Un-Commingling', short: 'Forensic Reconstruction',
    say: 'All I have is statements, and personal and business are mixed.',
    aiNote: 'Large statement stacks move much faster, which brings multi-year quotes down.',
    humanNote: 'Everything is entered and checked without AI. We never run your statements through it.' },
  { slug: 'desktop-migration', n: '03', title: 'Moving from QuickBooks Desktop to Online', short: 'Desktop Migration',
    say: 'I need to get off QuickBooks Desktop.',
    aiNote: 'The move goes faster, especially with many accounts and years.',
    humanNote: 'Extraction, checks, and setup run on fixed-rule scripts and by hand. We don’t use AI on your data.' },
  { slug: 'audit-lender-readiness', n: '04', title: 'Audit, Lender & Legal Readiness', short: 'Lender & Legal Readiness',
    say: 'Someone else is about to check my numbers.',
    aiNote: 'Faster when an underwriting or court calendar is fixed.',
    humanNote: 'We never use AI on privileged or regulated records.' },
  { slug: 'white-label-cpa', n: '05', title: 'White-Label Cleanup for CPAs, EAs & Attorneys', short: 'For CPAs & Attorneys',
    say: 'I’m a CPA, EA, or attorney with a client’s books to fix.',
    aiNote: 'Fast overflow turnaround with no offshore processing.',
    humanNote: 'Fits engagement letters and firm policies that prohibit AI processing.' },
  { slug: 'monthly-bookkeeping', n: '06', title: 'Monthly Full-Charge Bookkeeping', short: 'Monthly Bookkeeping',
    say: 'I want the books kept clean every month.',
    aiNote: 'Routine work is accelerated. Michelle reviews every close.',
    humanNote: 'A traditional senior-accountant monthly close. We don’t use AI on your data.' },
  { slug: 'tax-preparation', n: '07', title: 'Business & Personal Tax Preparation', short: 'Tax Preparation',
    say: 'I need returns prepared, current or catch-up.',
    aiNote: 'Messy multi-year history becomes tax-ready books faster. Michelle prepares and signs every return herself.',
    humanNote: 'We never run W-2s, 1099s, K-1s, or bank records through AI.' },
];

// "Tell us which part." — written in the visitor's voice, spread across who actually shows up.
// Order: small business owners, larger companies, professionals, and the one everyone has heard.
export const ROUTER = [
  { say: 'I’m behind on my books and don’t know where to start.', to: 'qbo-cleanup' },
  { say: 'QuickBooks says one thing. My bank says another.', to: 'qbo-cleanup' },
  { say: 'My business and personal spending got mixed together.', to: 'forensic-reconstruction' },
  { say: 'I have unfiled tax returns, or a deadline coming.', to: 'tax-preparation' },
  { say: 'I want someone to keep the books right every month.', to: 'monthly-bookkeeping' },
  { say: 'We’re still on QuickBooks Desktop and need to move.', to: 'desktop-migration' },
  { say: 'Our history is stuck in industry software nobody can export.', to: 'desktop-migration' },
  { say: 'A lender, investor, or buyer needs financials that hold up.', to: 'audit-lender-readiness' },
  { say: 'I’m a CPA, EA, or attorney with a client’s books to fix.', to: 'white-label-cpa' },
  { say: 'Another bookkeeper left me with incomplete or damaged books.', to: 'qbo-cleanup' },
];

export const REPUTATION = {
  platform: 'Thumbtack',
  rating: '4.6',
  reviews: '55+',
  hires: '~100',
  themes: [
    ['Straight answers, no upselling', 'Clients say they were told plainly what they needed, and what they didn’t.'],
    ['Calm under tight deadlines', 'Clients who arrived behind or up against a date describe steady, organized work.'],
    ['Clear S-Corp and LLC guidance', 'Owners mention plain-English explanations of how their entity’s books should work.'],
    ['Direct access to the principals', 'Clients work with Michelle and Sean, not a rotation of reps.'],
  ],
  // Exact, approved client quotes go here. Empty on purpose so nothing is invented.
  verbatimQuotes: [],
};

export const RULES = [
  ['We say what’s wrong.', 'Plainly, including the parts nobody wants to hear. Books nobody is honest about can’t be fixed.'],
  ['No blame.', 'A past bookkeeper, a bad conversion, years in a shoebox. How it got this way doesn’t change the fix.'],
  ['To the cent, or we show you what’s missing.', 'Every statement period is checked. If one can’t close, you see exactly which record is missing and why. “Close enough” is not a status.'],
  ['Your books stay yours.', 'Your file, your records, your subscription, at every stage.'],
];

// The story. Each beat pins one card and moves the scene to `t` (see src/world/world.js).
// who: whose step it is. status: where the project stands. night: the scene is still dark here.
export const BEATS = [
  { t: 0, h: '“Tell us what’s going on.”', p: ['That’s how Michelle starts every first call.'] },
  { t: 1, h: 'Then tell us how we can help.', p: ['Tell us your story and your goals.'] },
  { t: 3, h: 'A place for everything and everything in its place.', p: ['Untangled, collated and mapped.'] },
  { t: 4, h: 'Whatever is wrong gets found.', p: ['Missing, misplaced or plain wrong.'] },
  { t: 5, h: 'Corrected whole and in parts.', p: ['Doubles out, gaps filled, overwrites turned back, strays sent home.'] },
  { t: 6, h: 'When only you know, we ask.', p: ['We don’t guess or generalize on expenses. We ask.'] },
  { t: 7.75, h: 'A new dawn, a new day.', p: ['From storm to stack, ready for use.'] },
  { t: 8.55, h: 'The books match your records.', p: ['Deviations eliminated or explained, trends faithful to reality.'] },
  { t: 9.4, h: 'Ready for everyday work.', p: ['Clean books, clean workflows.'] },
  { t: 10.25, h: 'Reports you can defend.', p: ['Where you’ve been and where you’re going.'] },
  { t: 11, h: 'Practicing best practices.', p: ['Ready for taxes, raising capital or integration with 3rd party software.'] },
  { t: 12, h: 'And then it’s yours.', p: ['Take it from here, or have us keep it clean.'],
    end: [
      { href: '#tracks', text: 'Project Complete', sub: 'Offboarding and handoff, with support to you or your ongoing provider on our work.' },
      { href: '/monthly-bookkeeping/', text: 'Ongoing Services', sub: 'Monthly service contract, same stellar service and knowing we pick up our phone.', keep: true },
    ] },
];


// Long-form service pages.
export const SERVICES = {
  'qbo-cleanup': {
    metaTitle: 'Cleanup & Rescue for QuickBooks Online | Full Charge Business Solutions',
    description: 'Duplicate bank-feed deposits, negative balances, forced reconciliations, years behind. We repair your QuickBooks Online file or start a clean one, and make it match your statements. AI-Accelerated or 100% Human-Only. Call (424) 290-0157.',
    h1: 'Your QuickBooks file looks fine until someone checks it.',
    lede: 'Bank feeds that imported the same months twice. Balances that went negative. Reconciliations someone forced to make the numbers match. We weigh repairing your file against starting a clean one, tell you what each would take, and then make the books match your statements.',
    symptomsTitle: 'You’re in the right place if…',
    symptoms: [
      'A bank feed disconnected and reconnected, and now income is doubled or checking shows a balance you know is wrong.',
      'Uncategorized Income, Uncategorized Expense, or Ask My Accountant is where transactions go to wait.',
      'Loan, credit card, or payroll liability balances don’t match the statements.',
      'Reconciliations were forced, undone, or stopped months or years ago.',
      'Your CPA asked for clean financials and you’re not sure what they’d find.',
    ],
    stepsTitle: 'How a cleanup runs',
    steps: [
      ['Look before touching', 'We review the file and the statements you have, then tell you plainly what’s wrong.'],
      ['Repair it, or start clean', 'A few tangled accounts are often faster to rebuild in a new file. A file with loans, inventory, invoicing, or connected systems is usually worth repairing in place. Michelle walks you through both.'],
      ['Make it match', 'Duplicates come out, missing transactions go in, and every bank, card, payroll, and loan account is reconciled to its statements, period by period, to $0.00.'],
      ['Walk through it together', 'Michelle goes over everything that was done and answers your questions. The books, and the file, are yours.'],
    ],
    quoteTitle: 'How it’s quoted',
    quoteNote: 'No prices here, because two files with the same revenue can hide completely different problems. On the first call we ask how many accounts and years are involved and which quote track you want. If the file needs a closer look before we can scope it, we’ll say so.',
    faqs: [
      ['How far behind is too far?', 'If the bank and card statements exist, the books can be rebuilt from them. Multi-year catch-up is a normal part of this work.'],
      ['Will you criticize whoever did the books before?', 'No. How it got this way doesn’t change the fix, and it isn’t worth your money for us to dwell on it.'],
      ['Do we keep our QuickBooks file?', 'Yes. It’s your file and your subscription before, during, and after the cleanup.'],
    ],
    related: ['forensic-reconstruction', 'desktop-migration', 'monthly-bookkeeping'],
  },
  'forensic-reconstruction': {
    metaTitle: 'Forensic Bookkeeping Reconstruction & Un-Commingling | Full Charge Business Solutions',
    description: 'No QuickBooks file, missing years, or personal and business spending mixed together? We rebuild the ledger from bank, card, and brokerage statements and prove every period to $0.00. Call (424) 290-0157.',
    h1: 'No books? If the statements exist, the books can be rebuilt.',
    lede: 'Years of bank, credit card, and brokerage statements, with personal and business spending mixed together. We rebuild the ledger from the statements themselves, separate what belongs to the business, and prove every period ties out before anything goes into QuickBooks.',
    symptomsTitle: 'You’re in the right place if…',
    symptoms: [
      'Your bank only offers PDFs or scans for the years you’re missing.',
      'Business expenses went through personal accounts, or the other way around.',
      'Some statement months are missing and you can’t tell whether an account opened later or there’s a real gap.',
      'An investor, tax preparer, or attorney needs annual P&Ls built from the original records.',
    ],
    stepsTitle: 'How a reconstruction is proved',
    steps: [
      ['Map the coverage', 'Every account and every statement period, listed. A gap in the records shows up as a gap, not a guess.'],
      ['Extract every line', 'Each transaction comes off the statement with its date, description, amount, and running balance.'],
      ['Prove the chain', 'Beginning balance plus deposits minus withdrawals must equal ending balance, and each ending balance must equal the next beginning balance. To $0.00, every period.'],
      ['Separate and post', 'Business activity goes into the business books. Personal activity is recorded as owner activity or left out, whichever is correct for your entity. Michelle reviews the categorization.'],
    ],
    quoteTitle: 'How it’s quoted',
    quoteNote: 'Statement stacks vary a lot in page count and in how mixed the accounts are, so we scope reconstruction on the phone: how many accounts, how many years, and which quote track you want.',
    faqs: [
      ['What if some statements are missing?', 'The coverage map shows exactly which months are missing, so you know precisely what to request from the bank.'],
      ['Personal statements are sensitive. Who sees them?', 'Michelle and Sean. On the 100% Human-Only track, we never use AI on them.'],
    ],
    related: ['qbo-cleanup', 'audit-lender-readiness', 'tax-preparation'],
  },
  'desktop-migration': {
    metaTitle: 'Moving from QuickBooks Desktop to Online | Full Charge Business Solutions',
    description: 'Intuit ended services for QuickBooks Desktop 2023 after May 31, 2026. We move the years that matter to QuickBooks Online, tie opening balances, loans, and payroll, and leave the clutter behind. Call (424) 290-0157.',
    h1: 'Moving off QuickBooks Desktop shouldn’t mean moving the mess.',
    lede: 'Intuit ended payroll, online banking, live support, and security updates for QuickBooks Desktop 2023 after May 31, 2026. A blind conversion carries every closed account and old error into the cloud. We move the timeframe you actually need, tie it to the statements, and leave the Desktop file intact as your archive.',
    symptomsTitle: 'You’re in the right place if…',
    symptoms: [
      'You’re on QuickBooks Desktop 2023 or older and losing bank feeds, payroll, or support.',
      'The file carries years of closed loans, cards, and accounts nobody uses.',
      'A conversion left you with opening balances that don’t reconcile.',
      'Your history lives in industry software that doesn’t export cleanly.',
    ],
    stepsTitle: 'How the move works',
    steps: [
      ['Choose the window', 'We agree on the timeframe that belongs in QuickBooks Online. Everything before it stays in Desktop, untouched, for reference.'],
      ['Extract and verify', 'Balances, lists, and history for that window come out and are checked against statements and loan schedules to $0.00.'],
      ['Set up the new file', 'Opening balances, loans, and payroll are entered so the new file starts reconciled, not approximately right.'],
      ['Review before you use it', 'Michelle reviews the chart of accounts, payroll structure, and opening balance sheet before you start working in the new file.'],
    ],
    quoteTitle: 'How it’s quoted',
    quoteNote: 'Sean handles the extraction, including from software other bookkeepers won’t touch. Michelle handles the accounting. Call with your account count and the timeframe you need, and we’ll compare the two quote tracks.',
    faqs: [
      ['Do we lose our Desktop history?', 'No. The Desktop file stays as it is, as your archive. QuickBooks Online starts clean from the window we agree on.'],
      ['We have dozens of closed loans and cards. Do those move?', 'Only what belongs on the balance sheet inside the chosen window. Closed accounts stay in the archive.'],
      ['Our records are in industry-specific software. Can you get them out?', 'That’s a large part of what Sean does. Tell us the system on the first call and we’ll tell you what it takes.'],
    ],
    related: ['qbo-cleanup', 'monthly-bookkeeping', 'forensic-reconstruction'],
  },
  'audit-lender-readiness': {
    metaTitle: 'Audit, Lender & Legal Readiness | Full Charge Business Solutions',
    description: 'Statement-verified P&Ls and balance sheets for SBA underwriters, investors, CPAs, Enrolled Agents, and attorneys, reconciled to $0.00. AI-Accelerated or 100% Human-Only. Call (424) 290-0157.',
    h1: 'When someone else is about to check your numbers.',
    lede: 'A lender, an investor, opposing counsel, or a CPA is going to look closely. We rebuild and reconcile every account to its statements, so the P&L and balance sheet you hand over are backed line by line.',
    symptomsTitle: 'You’re in the right place if…',
    symptoms: [
      'A lender, bank, or buyer has paused until your financials tie out.',
      'Your CPA, Enrolled Agent, or tax attorney needs years of statements organized and reconciled to work from.',
      'Counsel needs owner draws, loans, and transfers between entities clearly separated.',
      'The records are privileged or regulated, and AI is off the table.',
    ],
    stepsTitle: 'What you hand over',
    steps: [
      ['Reconciled accounts', 'Every bank, card, and loan account reconciled to its statements, period by period, to $0.00.'],
      ['Clean separations', 'Owner draws, loans, and transfers between entities recorded as what they are.'],
      ['Financial statements', 'A P&L and balance sheet built on those reconciliations.'],
      ['A handoff package', 'Organized for the professional who will rely on it: your CPA, EA, attorney, or underwriter.'],
    ],
    quoteTitle: 'Speed or privilege',
    quoteNote: 'Working against an underwriting or court calendar? AI-Accelerated is faster. Working under privilege or strict privacy rules? 100% Human-Only means we don’t use AI on any of it.',
    faqs: [
      ['Will you work directly with our CPA, EA, or attorney?', 'Yes. The work is built for them to review.'],
      ['Do you represent us before the IRS?', 'No. Full Charge does not represent clients in audits, appeals, or collections. We build the reconciled books your representative needs.'],
      ['Can we require 100% Human-Only for legal records?', 'Yes. Choose the track before any document is shared and it applies to the whole engagement.'],
    ],
    related: ['forensic-reconstruction', 'tax-preparation', 'white-label-cpa'],
  },
  'white-label-cpa': {
    metaTitle: 'White-Label Bookkeeping Cleanup for CPAs, EAs & Attorneys | Full Charge Business Solutions',
    description: 'A US-based, books-only cleanup partner for CPA, EA, and law firms. No offshore IRC § 7216 consent issues, non-poach terms, AI-Accelerated or 100% Human-Only per file. Call (424) 290-0157.',
    h1: 'Your client’s QuickBooks file is not the best use of your season.',
    lede: 'We clean up the books behind your engagement and hand them back reconciled, so your team can prepare, advise, and sign. US-based principals, books only, under non-poach terms. The client stays yours.',
    symptomsTitle: 'Why firms use us',
    symptoms: [
      '100% US-based principals and no offshore processing, so there’s no offshore IRC § 7216 consent to manage.',
      'Books only, under non-poach terms. Your firm keeps the relationship, the return, and the advice.',
      'Senior accounting review from Michelle. Deterministic statement tie-outs from Sean.',
      'AI-Accelerated or 100% Human-Only, chosen per file to match your engagement letter.',
    ],
    stepsTitle: 'How a file moves',
    steps: [
      ['Walk us through it', 'Call with the account count, the years, and the state of the file. We’ll tell you what it takes so you can quote your client.'],
      ['Set the boundary', 'You choose the quote track for that file before any document is shared.'],
      ['We reconcile it', 'Every account reconciled to its statements, with the decisions documented.'],
      ['You take it from there', 'Reconciled books, ready for your team to prepare, review, and sign.'],
    ],
    quoteTitle: 'How it’s quoted',
    quoteNote: 'Call Michelle and Sean directly about one bad file on your desk or about ongoing overflow. Scoping is straightforward, and there’s no sales pitch.',
    faqs: [
      ['Can we look at a file together before we quote our client?', 'Yes. Walk us through it on a call and we’ll scope it with you.'],
      ['Can some files run AI-Accelerated and others 100% Human-Only?', 'Yes. The boundary is set per engagement, before any document is shared.'],
      ['Will you contact our client?', 'Only as you arrange it. Under our non-poach terms, the client relationship stays with your firm.'],
    ],
    related: ['qbo-cleanup', 'forensic-reconstruction', 'audit-lender-readiness'],
  },
  'monthly-bookkeeping': {
    metaTitle: 'Monthly Bookkeeping | Full Charge Business Solutions',
    description: 'Once it’s clean, we keep it clean. Every bank, card, payroll, and loan account reconciled monthly, with a P&L and balance sheet every month. Call (424) 290-0157.',
    h1: 'Once it’s clean, we keep it clean.',
    lede: 'Most cleanups start with a few months nobody reconciled. We reconcile every active account every month and send you a P&L and balance sheet, so small problems get caught while they’re still small.',
    symptomsTitle: 'Every month',
    symptoms: [
      'Every checking, savings, credit card, and loan account reconciled to its statement.',
      'Payroll recorded so wages, taxes, and liabilities tie out.',
      'A P&L and balance sheet.',
      'Missing receipts, duplicate charges, and odd balances flagged when they happen, not at year end.',
    ],
    stepsTitle: 'How it starts',
    steps: [
      ['Start from clean', 'If your books are current and correct, we pick up from there. If they aren’t, we catch up first.'],
      ['Close each month', 'Every active account reconciled to its statement.'],
      ['Report', 'A P&L and balance sheet every month.'],
      ['Year end', 'Clean books for your tax preparer, or for Michelle if we’re preparing the return.'],
    ],
    quoteTitle: 'How it’s quoted',
    quoteNote: 'Call with your monthly transaction volume, how many accounts you have, and which quote track fits your business.',
    faqs: [
      ['Can you work with our outside CPA?', 'Yes. Clean monthly closes make their year-end work faster.'],
      ['Our current year is already a mess.', 'Then we catch up and reconcile first, and the monthly work starts from a clean baseline.'],
    ],
    related: ['qbo-cleanup', 'tax-preparation', 'desktop-migration'],
  },
  'tax-preparation': {
    metaTitle: 'Business & Personal Tax Preparation, Federal & California | Full Charge Business Solutions',
    description: 'S-Corp, LLC, Schedule C, and personal 1040 returns, federal and California, prepared and signed by Michelle Triglianos as a paid tax preparer, built on reconciled books. Current, amended, and catch-up. Call (424) 290-0157.',
    h1: 'A return is only as good as the books underneath it.',
    lede: 'Michelle Triglianos prepares and signs federal and California returns for businesses and individuals, goes over them with you, and hands them to you to file. When the books need work first, we do that first, so the return is built on numbers that reconcile.',
    symptomsTitle: 'What we prepare',
    symptoms: [
      'Business returns: S-Corporations, LLCs, and Schedule C, federal and California.',
      'Personal Form 1040: current year, amended, and multi-year catch-up.',
      'Unfiled years together with the cleanup they need, in order.',
      'You review every return with Michelle, and you’re the one who files it.',
    ],
    stepsTitle: 'How a return gets done',
    steps: [
      ['Books first', 'If the books aren’t reconciled, that comes first. Returns are prepared from verified numbers.'],
      ['Prepare', 'Michelle prepares the return and signs it as the paid preparer, with her PTIN.'],
      ['Go over it together', 'She walks you through the completed return and answers your questions.'],
      ['You file it', 'You get the finished return and send it in. If it comes back, we help you sort out why.'],
    ],
    quoteTitle: 'Privacy on tax records',
    quoteNote: 'Many tax clients choose 100% Human-Only, so we never run their W-2s, 1099s, and K-1s through AI. Tell us which track you want when you call.',
    faqs: [
      ['Can you do several unfiled years and a cleanup in QuickBooks together?', 'Yes, and it’s a common engagement: reconcile the prior years first, then prepare each year’s returns in order.'],
      ['Who files the return?', 'You do. Michelle prepares it, signs it, and goes over it with you first. If the IRS or the state sends it back, we help you fix it.'],
      ['I’m not in California. Can you still help?', 'With the books, yes, anywhere in the US. For a tax return, tell us your state when you call. Some states have their own rules for paid preparers, so we’ll tell you whether we can prepare it.'],
      ['Can you handle an IRS audit or collections for us?', 'No. Full Charge doesn’t represent clients before the IRS. We build the reconciled books your CPA, EA, or tax attorney needs to represent you.'],
    ],
    related: ['qbo-cleanup', 'forensic-reconstruction', 'monthly-bookkeeping'],
  },
};

// Pages that carry the regulatory disclosure in the body (the footer carries it everywhere).
export const DISCLOSURE_PAGES = new Set(['tax-preparation', 'audit-lender-readiness']);
