// Data model for The DigiBoost Crown Quest (Streamlined 5-Realm Edition).
// 5 Kingdoms representing agency services (6 fast interactive trials total),
// merging TVC Ad Videos + AI Video Production into the finale realm: Video & AI Production.

export const FAST_SOLVE_MS = 25000; // under 25 seconds = fast-completion bonus

export const SCORING = {
    CORRECT: 100,
    FAST: 50,
    NO_MISTAKES: 25,
    WRONG: -20,
};

export const KINGDOMS = [
    {
        id: 'smm',
        name: 'SMM & Branding',
        title: 'The Kingdom of Identity',
        icon: 'fa-solid fa-bullhorn',
        gem: 'Brand Gem',
        gemColor: '#00f2fe',
        playerTitle: 'Brand Builder',
        message: 'Need a brand people remember? DigiBoost builds brands that stand out.',
        puzzles: [
            {
                key: 'build-the-brand',
                name: 'Build the Brand',
                type: 'brand-board',
                prompt: 'Place the matching element into each slot of the Brand Identity Board (Tap or Drag).',
                slots: [
                    { id: 'slot-logo', category: 'logo', label: 'Logo Mark', icon: 'fa-solid fa-crown' },
                    { id: 'slot-color', category: 'color', label: 'Color Palette', icon: 'fa-solid fa-palette' },
                    { id: 'slot-font', category: 'font', label: 'Typeface', icon: 'fa-solid fa-font' },
                    { id: 'slot-tagline', category: 'tagline', label: 'Tagline', icon: 'fa-solid fa-quote-left' },
                ],
                chips: [
                    {
                        id: 'logo-1',
                        category: 'logo',
                        label: 'Bold Crown Monogram',
                        badge: '👑 DIGIBOOST',
                        correct: true,
                        hint: 'A distinguished royal agency mark'
                    },
                    {
                        id: 'logo-2',
                        category: 'logo',
                        label: 'Generic Clipart Icon',
                        badge: '🌀 ClipArt',
                        correct: false,
                        hint: 'Blurry stock icon'
                    },
                    {
                        id: 'color-1',
                        category: 'color',
                        label: 'Cyan + Deep Navy',
                        swatches: ['#00f2fe', '#070d0e', '#9ada00'],
                        correct: true,
                        hint: 'High-contrast luxury cyber palette'
                    },
                    {
                        id: 'color-2',
                        category: 'color',
                        label: 'Clashing Neon Rainbow',
                        swatches: ['#ff0055', '#ff9900', '#00ff66', '#9900ff'],
                        correct: false,
                        hint: 'Unbalanced overwhelming hues'
                    },
                    {
                        id: 'font-1',
                        category: 'font',
                        label: 'Clean Modern Sans',
                        fontFamily: "'Outfit', sans-serif",
                        correct: true,
                        hint: 'Geometric, crisp and authoritative'
                    },
                    {
                        id: 'font-2',
                        category: 'font',
                        label: 'Messy Script',
                        fontFamily: "'Sacramento', cursive",
                        correct: false,
                        hint: 'Hard to read at body scale'
                    },
                    {
                        id: 'tagline-1',
                        category: 'tagline',
                        label: '"Impossible to Ignore"',
                        correct: true,
                        hint: 'Unapologetically memorable'
                    },
                    {
                        id: 'tagline-2',
                        category: 'tagline',
                        label: '"We Do Marketing Stuff"',
                        correct: false,
                        hint: 'Vague and forgettable'
                    },
                ],
            },
        ],
    },
    {
        id: 'leadgen',
        name: 'Lead Generation',
        title: 'The Kingdom of Growth',
        icon: 'fa-solid fa-chart-line',
        gem: 'Growth Gem',
        gemColor: '#9ada00',
        playerTitle: 'Growth Hunter',
        message: "Ready to turn attention into customers? Let's build your funnel.",
        puzzles: [
            {
                key: 'catch-the-customer',
                name: 'Catch the Customer',
                type: 'radar',
                prompt: 'Catch 3 high-intent prospects for the sales pipeline. Let casual browsers and bots pass by!',
                targetGoal: 3,
                prospects: [
                    { id: 'p1', intent: 'low', text: '"Just browsing, maybe someday"', badge: 'Casual Browser', tip: 'Low intent — don’t waste ad spend!' },
                    { id: 'p2', intent: 'high', text: '"Requested a custom price quote today"', badge: 'Ready to Buy', tip: 'High buying intent captured! (+100 pts)' },
                    { id: 'p3', intent: 'low', text: 'Bounced in 1.5 seconds', badge: 'High Bounce', tip: 'Unengaged traffic — skipped!' },
                    { id: 'p4', intent: 'high', text: '"Added enterprise tier to cart, ready to pay"', badge: 'Checkout Ready', tip: 'Commercial lead captured! (+100 pts)' },
                    { id: 'p5', intent: 'low', text: 'Bot traffic from overseas proxy click farm', badge: 'Bot Traffic', tip: 'Click fraud prevented! (-20 pts)' },
                    { id: 'p6', intent: 'high', text: '"Booked a 30-min strategy session call"', badge: 'High Urgency', tip: 'Sales call booked! (+100 pts)' },
                ],
            },
        ],
    },
    {
        id: 'influencer',
        name: 'Influencer Marketing',
        title: 'The Kingdom of Influence',
        icon: 'fa-solid fa-hashtag',
        gem: 'Influence Gem',
        gemColor: '#ff8fd6',
        playerTitle: 'Trend Maker',
        message: "Your audience is already listening. Let's find the right voice.",
        puzzles: [
            {
                key: 'match-the-audience',
                name: 'Match the Audience',
                type: 'match-pairs',
                prompt: 'Match each creator with the target audience they authentically influence (Tap or Drag).',
                left: [
                    { id: 'creator-fashion', label: 'Streetwear Stylist', icon: 'fa-solid fa-shirt' },
                    { id: 'creator-gaming', label: 'Pro Esports Streamer', icon: 'fa-solid fa-gamepad' },
                    { id: 'creator-food', label: 'Artisan Foodie Vlogger', icon: 'fa-solid fa-utensils' },
                ],
                right: [
                    { id: 'aud-gaming', label: 'Competitive Gamers & Techies', matches: 'creator-gaming', icon: 'fa-solid fa-headset' },
                    { id: 'aud-food', label: 'Foodies & Home Chefs', matches: 'creator-food', icon: 'fa-solid fa-bowl-food' },
                    { id: 'aud-fashion', label: 'Sneakerheads & Fashionistas', matches: 'creator-fashion', icon: 'fa-solid fa-vest-patches' },
                ],
            },
        ],
    },
    {
        id: 'seo',
        name: 'SEO Optimization',
        title: 'The Kingdom of Search',
        icon: 'fa-solid fa-magnifying-glass',
        gem: 'Search Gem',
        gemColor: '#00c6ff',
        playerTitle: 'Search Wizard',
        message: "Being great isn't enough if nobody finds you. Let's put your brand where people search.",
        puzzles: [
            {
                key: 'climb-the-rankings',
                name: 'Climb the Rankings',
                type: 'search-tower',
                prompt: 'Select the 3 legitimate optimizations that catapult a website to Rank #1 on DigiSearch!',
                targetRank: 1,
                startRank: 12,
                options: [
                    {
                        id: 'opt1',
                        label: 'Lightning Mobile Speed & Core Web Vitals',
                        badge: 'Technical SEO',
                        correct: true,
                        rankImpact: -4,
                        tip: 'Google rewards instant page loads and responsive mobile layouts.'
                    },
                    {
                        id: 'opt2',
                        label: 'Original, High-Value Content Matching Search Intent',
                        badge: 'On-Page SEO',
                        correct: true,
                        rankImpact: -4,
                        tip: 'Comprehensive, helpful answers earn top authority rankings.'
                    },
                    {
                        id: 'opt3',
                        label: 'Optimized Title Tags, Meta Descriptions & Schema',
                        badge: 'Structure SEO',
                        correct: true,
                        rankImpact: -3,
                        tip: 'Helps search engine crawlers understand and feature your pages.'
                    },
                    {
                        id: 'opt4',
                        label: 'Hidden White-on-White Keyword Stuffing',
                        badge: 'Black-Hat Trap',
                        correct: false,
                        rankImpact: +5,
                        tip: 'Search algorithms instantly penalize hidden keyword stuffing!'
                    },
                    {
                        id: 'opt5',
                        label: 'Buying 50,000 Spammy Backlinks from Link Farms',
                        badge: 'Spam Penalty',
                        correct: false,
                        rankImpact: +5,
                        tip: 'Triggers Google algorithmic penalty and deranks site.'
                    },
                ],
            },
        ],
    },
    {
        id: 'video-ai',
        name: 'Video & AI Production',
        title: 'The Kingdom of Cinema & AI',
        icon: 'fa-solid fa-clapperboard',
        gem: 'Cinema AI Gem',
        gemColor: '#f5c542',
        playerTitle: 'AI Story Master',
        message: "Have a story worth watching? Let's turn it into a next-gen commercial powered by cinema and AI.",
        puzzles: [
            {
                key: 'build-the-story',
                name: 'Build the Story',
                type: 'storyboard',
                prompt: 'Arrange the four cinematic storyboard frames in the proven commercial order: Problem → Discovery → Solution → Result.',
                frames: [
                    {
                        id: 'problem',
                        step: 1,
                        name: 'Problem',
                        icon: 'fa-solid fa-triangle-exclamation',
                        desc: 'Customer struggles with outdated, invisible marketing.',
                        visual: '🌧️ Frustrated brand owner with falling sales chart',
                    },
                    {
                        id: 'discovery',
                        step: 2,
                        name: 'Discovery',
                        icon: 'fa-solid fa-lightbulb',
                        desc: 'Customer discovers DigiBoost’s cinematic growth system.',
                        visual: '✨ Golden lightbulb turns on, revealing high-impact blueprint',
                    },
                    {
                        id: 'solution',
                        step: 3,
                        name: 'Solution',
                        icon: 'fa-solid fa-wand-magic-sparkles',
                        desc: 'Launches stunning 3D commercial & AI-powered video ad push.',
                        visual: '🎬 Cinema camera rolling dynamic 3D commercial',
                    },
                    {
                        id: 'result',
                        step: 4,
                        name: 'Result',
                        icon: 'fa-solid fa-trophy',
                        desc: 'Brand doubles revenue, capturing industry dominance.',
                        visual: '👑 Smiling founder wearing crown with 5x revenue trophy',
                    },
                ],
            },
            {
                key: 'prompt-the-story',
                name: 'Prompt the AI Video',
                type: 'ai-prompt-studio',
                prompt: 'Engineer your AI commercial prompt by selecting one element from each category.',
                categories: [
                    {
                        key: 'subject',
                        label: '1. Subject',
                        options: ['A Royal Brand Explorer', 'A Rising Founder', 'A Cyber-Lion Mascot']
                    },
                    {
                        key: 'style',
                        label: '2. Visual Style',
                        options: ['8K Cinematic Film', 'Cyberpunk Neon Anime', 'Hyper-Realistic Commercial']
                    },
                    {
                        key: 'voice',
                        label: '3. Voiceover Tone',
                        options: ['Inspiring Royal Narrator', 'Bold TVC Announcer', 'Visionary Guide']
                    },
                    {
                        key: 'scene',
                        label: '4. Environment',
                        options: ['A Golden Throne Room', 'A High-Tech Hologram Studio', 'Sunrise Over Digital Kingdom']
                    },
                ],
                previewTemplate: (sel) =>
                    `Prompt: "${sel.subject || '[choose subject]'}, captured in stunning ${(sel.style || '[choose style]').toLowerCase()}, voiced by an ${(sel.voice || '[choose tone]').toLowerCase()}, illuminated by ${(sel.scene || '[choose environment]').toLowerCase()}."`,
            },
        ],
    },
];

export const TOTAL_TRIALS = KINGDOMS.reduce((sum, k) => sum + k.puzzles.length, 0);

export const RESULT_TITLES = KINGDOMS.reduce((acc, k) => {
    acc[k.id] = k.playerTitle;
    return acc;
}, {});
