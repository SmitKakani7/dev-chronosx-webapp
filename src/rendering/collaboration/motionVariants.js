// Shared framer-motion variants for the Collaboration page (match the Our EA page).

export const EASE = [0.22, 1, 0.36, 1];

export const VIEWPORT = { once: true, amount: 0.2 };

export const staggerContainer = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
};

export const fadeSlideUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

export const cardVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

export const cardHover = {
    y: -6,
    scale: 1.02,
    borderColor: 'rgba(51, 172, 224, 0.55)',
    transition: { type: 'spring', stiffness: 300, damping: 20 },
};

export const buttonHover = {
    scale: 1.05,
    transition: { type: 'spring', stiffness: 300, damping: 18 },
};

export const buttonTap = { scale: 0.96 };
