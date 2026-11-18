import React from 'react';
import { extractAvailableCredits } from '@/lib/credits';

export function parseCreditAmount(res) {
    if (!res) return null;
    const candidates = [
        extractAvailableCredits(res),
        extractAvailableCredits(res?.data),
        res?.data?.credits_given,
        res?.data?.credits,
        res?.credits_given,
        res?.credits,
        res?.data?.data?.credits_given,
        res?.data?.data?.credits,
        res?.data?.available_credits,
        res?.data?.availableCredits,
    ];
    for (const val of candidates) {
        if (val !== undefined && val !== null && val !== '') {
            const num = Number(val);
            if (!Number.isNaN(num)) return num;
        }
    }
    return null;
}

export function renderWithBoldPlaceholders(templateText, replacements) {
    if (!templateText || typeof templateText !== 'string') return templateText;
    let parts = [templateText];
    Object.entries(replacements).forEach(([placeholder, value]) => {
        if (value === undefined || value === null || value === '') return;
        const nextParts = [];
        parts.forEach((part) => {
            if (typeof part === 'string' && part.includes(placeholder)) {
                const subParts = part.split(placeholder);
                subParts.forEach((sub, idx) => {
                    nextParts.push(sub);
                    if (idx < subParts.length - 1) {
                        nextParts.push(<strong key={`${placeholder}-${idx}`}>{value}</strong>);
                    }
                });
            } else {
                nextParts.push(part);
            }
        });
        parts = nextParts;
    });
    return parts;
}

export function getBrokerDisplayName(b) {
    if (!b) return '';
    if (b.name && b.name !== 'Forex & CFD Trading') return b.name;
    if (b.name_ph && b.name_ph !== 'Forex at CFD Trading' && b.name_ph !== 'Forex & CFD Trading') return b.name_ph;
    return b.name || b.broker_name || '';
}
