// Static copy for the Collaboration page.

export const COLLABORATION_TYPES = [
    'Arbitrage Algo Collaboration',
    'Custom Algo Development',
    'Algo on Rent',
    'IB Partnership',
    'Other',
];

export const TRADING_PLATFORMS = ['MT5', 'MT5', 'Other'];

export const ENQUIRY_SECTION_ID = 'collaboration-enquiry';
export const ECOSYSTEM_SECTION_ID = 'collaboration-ecosystem';

export const COLLABORATION_MODELS = [
    {
        id: 'arbitrage',
        number: '01',
        icon: 'arbitrage',
        tabLabel: 'Arbitrage Algo',
        title: 'Arbitrage Algo Collaboration',
        subtitle: 'Explore Advanced Arbitrage Trading Opportunities',
        paragraphs: [
            'Discover algorithmic solutions designed to identify and execute predefined arbitrage opportunities across supported trading environments.',
            'Our arbitrage collaboration model is designed for traders and businesses interested in exploring automated arbitrage technology.',
        ],
        lists: [
            {
                heading: 'What We Offer',
                items: [
                    'Arbitrage algorithm access.',
                    'Strategy-specific configurations.',
                    'Multi-platform compatibility, where supported.',
                    'Execution and risk-control configurations.',
                    'Technical setup and integration assistance.',
                    'Collaboration opportunities for eligible partners.',
                ],
            },
            {
                heading: 'Who Can Collaborate?',
                items: [
                    'Professional traders.',
                    'Arbitrage strategy developers.',
                    'Trading technology companies.',
                    'Trading communities.',
                    'Business partners.',
                ],
            },
        ],
        steps: null,
        cta: 'Explore Arbitrage Collaboration',
        enquiryType: 'Arbitrage Algo Collaboration',
    },
    {
        id: 'custom',
        number: '02',
        icon: 'code',
        tabLabel: 'Custom Algo',
        title: 'Custom Algo Development',
        subtitle: 'Turn Your Trading Strategy Into Automated Technology',
        paragraphs: [
            'Have a trading strategy that you want to automate?',
            'Lunar Wolf offers custom algorithm development services designed around your defined trading logic and technical requirements.',
            'From strategy planning to development, testing and deployment, we help transform trading concepts into automated trading systems.',
        ],
        lists: [
            {
                heading: 'Our Development Capabilities',
                items: [
                    'Custom Expert Advisor development.',
                    'MT5 and MT5 automation.',
                    'Custom entry and exit conditions.',
                    'Stop-loss and take-profit configurations.',
                    'Risk management implementation.',
                    'Strategy backtesting and optimization.',
                    'Trading indicator integration.',
                    'Custom execution logic.',
                    'Technical support and deployment.',
                ],
            },
            {
                heading: 'Who Can Collaborate?',
                items: [
                    'Independent traders.',
                    'Professional strategy developers.',
                    'Trading educators.',
                    'Financial technology businesses.',
                    'Trading communities.',
                ],
            },
        ],
        stepsHeading: 'Our Development Process',
        steps: [
            { title: 'Strategy Discussion', desc: 'Understand your trading concept and requirements.' },
            { title: 'Technical Planning', desc: 'Define the strategy logic and system architecture.' },
            { title: 'Development', desc: 'Build the algorithm according to approved specifications.' },
            { title: 'Testing', desc: 'Conduct testing using historical and demo trading environments.' },
            { title: 'Deployment', desc: 'Assist with installation and configuration.' },
            { title: 'Support', desc: 'Provide agreed technical assistance and maintenance.' },
        ],
        cta: 'Build Your Custom Algo',
        enquiryType: 'Custom Algo Development',
    },
    {
        id: 'rent',
        number: '03',
        icon: 'key',
        tabLabel: 'Algo on Rent',
        title: 'Algo on Rent',
        subtitle: 'Access Trading Algorithms Without Building From Scratch',
        paragraphs: [
            "Get access to available algorithmic trading solutions through Lunar Wolf's algo rental program.",
            'Explore available trading algorithms and select a rental arrangement based on your requirements, supported platforms and licensing conditions.',
        ],
        lists: [
            {
                heading: 'What You Get',
                items: [
                    'Access to available trading algorithms.',
                    'Flexible rental durations.',
                    'Supported platform configurations.',
                    'Algorithm installation assistance.',
                    'Technical onboarding.',
                    'Licensing and activation support.',
                    'Renewal options according to the selected plan.',
                ],
            },
            {
                heading: 'Explore Available Algo Categories',
                items: [
                    'Forex Trading Algos.',
                    'EURUSD Trading Algos.',
                    'Gold Trading Algos.',
                    'Arbitrage Algos.',
                    'Custom Strategy Algos.',
                ],
            },
        ],
        stepsHeading: 'How It Works',
        steps: [
            { title: 'Explore', desc: 'Explore available algorithms.' },
            { title: 'Select', desc: 'Select an algorithm.' },
            { title: 'Choose a Plan', desc: 'Choose an available rental plan.' },
            { title: 'License', desc: 'Complete the licensing process.' },
            { title: 'Activate', desc: 'Receive setup and activation assistance.' },
            { title: 'Start', desc: 'Start using the software on your supported trading environment.' },
        ],
        cta: 'Explore Algo Rentals',
        enquiryType: 'Algo on Rent',
    },
    {
        id: 'ib',
        number: '04',
        icon: 'network',
        tabLabel: 'IB Partnership',
        title: 'IB Partnership',
        subtitle: 'Build Your Network. Grow Your Brokerage Business.',
        paragraphs: [
            'Are you a trader, trading educator, influencer or community owner with an established network?',
            'Partner with Lunar Wolf through our Introducing Broker collaboration program and explore opportunities to generate brokerage-related commissions through eligible client referrals and trading activity.',
            'We aim to build long-term partnerships with individuals and businesses that want to expand their trading network.',
        ],
        lists: [
            {
                heading: 'IB Partnership Benefits',
                items: [
                    'Dedicated partnership assistance.',
                    'Broker referral opportunities.',
                    'Unique referral tracking, where available.',
                    'Transparent commission structures.',
                    'Partnership performance reporting.',
                    'Marketing and promotional resources.',
                    'Opportunities to expand your referral network.',
                    'Long-term business collaboration opportunities.',
                ],
            },
            {
                heading: 'Who Can Become an IB Partner?',
                items: [
                    'Forex traders.',
                    'Trading educators and mentors.',
                    'Trading signal providers.',
                    'Telegram community owners.',
                    'YouTube content creators.',
                    'Affiliate marketers.',
                    'Financial technology businesses.',
                    'Independent business developers.',
                ],
            },
        ],
        stepsHeading: 'How Our IB Partnership Works',
        steps: [
            { title: 'Apply for Partnership', desc: 'Submit your IB collaboration request.' },
            { title: 'Partner Verification', desc: 'Our team reviews your profile and eligibility.' },
            { title: 'Partnership Activation', desc: 'Complete the applicable broker and partnership formalities.' },
            { title: 'Get Your Referral Resources', desc: 'Receive approved referral links and promotional material.' },
            { title: 'Refer Eligible Clients', desc: 'Introduce potential clients through your approved referral channels.' },
            { title: 'Track Your Partnership', desc: 'Monitor eligible referrals and commissions through the available reporting process.' },
        ],
        cta: 'Become an IB Partner',
        enquiryType: 'IB Partnership',
    },
];

export const WHY_COLLABORATE = [
    { icon: 'chip', title: 'Technology-Focused Solutions', desc: 'Access algorithmic trading solutions and development capabilities designed around defined trading requirements.' },
    { icon: 'layers', title: 'Flexible Collaboration Models', desc: 'Choose between arbitrage collaborations, custom algo development, algo rentals and IB partnerships.' },
    { icon: 'headset', title: 'Dedicated Assistance', desc: 'Receive support during onboarding, technical discussions and agreed collaboration activities.' },
    { icon: 'document', title: 'Transparent Partnership Terms', desc: 'Understand the applicable licensing, pricing, commission structures and responsibilities before entering a partnership.' },
    { icon: 'growth', title: 'Business Growth Opportunities', desc: 'Explore opportunities to expand your services, reach new audiences and develop long-term business relationships.' },
    { icon: 'handshake', title: 'Collaborative Approach', desc: 'Work with a team focused on trading technology, automation and partnership development.' },
];

export const PARTNER_PROFILES = [
    { icon: 'user', title: 'Individual Traders', desc: 'Explore automated trading solutions and collaborate on strategy development.' },
    { icon: 'code', title: 'Algo Developers', desc: 'Bring your algorithmic trading expertise and explore development or technology partnerships.' },
    { icon: 'users', title: 'Trading Communities', desc: 'Expand your community offerings through algo access and eligible referral partnerships.' },
    { icon: 'book', title: 'Forex Educators', desc: 'Introduce trading automation technology and relevant educational opportunities to your audience.' },
    { icon: 'video', title: 'Influencers & Content Creators', desc: 'Explore referral-based business collaborations through approved partnership programs.' },
    { icon: 'building', title: 'Trading Businesses', desc: 'Discuss technology integration, algorithm licensing and strategic business collaborations.' },
];

export const GET_STARTED_STEPS = [
    { title: 'Choose Your Collaboration', desc: 'Select Arbitrage Algo, Custom Algo, Algo on Rent or IB Partnership.' },
    { title: 'Submit Your Requirements', desc: 'Tell us about your trading requirements, business model or partnership proposal.' },
    { title: 'Connect With Our Team', desc: 'Our team reviews your request and discusses the relevant technical or commercial details.' },
    { title: 'Finalize the Partnership', desc: 'Review the applicable terms, pricing, licensing and responsibilities.' },
    { title: 'Start Collaborating', desc: 'Begin your collaboration with the agreed onboarding and support process.' },
];

const FAQS = [
    { question: 'What types of collaborations does Lunar Wolf offer?', answer: 'Lunar Wolf offers arbitrage algo collaborations, custom algo development, algo rental opportunities and Introducing Broker partnerships.' },
    { question: 'Can I request a custom trading algorithm?', answer: 'Yes. You can share your trading strategy and technical requirements with our team for an initial discussion and development assessment.' },
    { question: 'Can I rent an existing trading algorithm?', answer: 'Yes. You can explore available algorithms, supported platforms, rental durations and applicable licensing terms.' },
    { question: 'Do you provide arbitrage algorithms?', answer: 'We offer arbitrage-related algorithmic solutions and collaboration opportunities, subject to availability, technical compatibility and applicable terms.' },
    { question: 'Who can become an IB partner?', answer: 'Traders, educators, influencers, community owners and eligible businesses can submit an IB partnership application for review.' },
    { question: 'How do IB partners earn commissions?', answer: 'Eligible partners may receive brokerage-related commissions based on the applicable broker agreement, referral structure and qualifying trading activity.' },
    { question: 'Do you provide technical support?', answer: 'Technical assistance is available according to the selected service and agreed support arrangement.' },
    { question: 'Can businesses collaborate with Lunar Wolf?', answer: 'Yes. Businesses can contact our team to discuss custom technology solutions, algorithm licensing and strategic partnerships.' },
    { question: 'Are trading profits guaranteed?', answer: 'No. Automated trading and arbitrage strategies involve market, execution and technical risks. Historical testing and past performance do not guarantee future results.' },
    { question: 'How can I start a collaboration?', answer: 'Complete the collaboration enquiry form, select your preferred partnership type and share your requirements. Our team will contact you to discuss the next steps.' },
];

export const FAQ_LEFT = FAQS.slice(0, 5);
export const FAQ_RIGHT = FAQS.slice(5);
