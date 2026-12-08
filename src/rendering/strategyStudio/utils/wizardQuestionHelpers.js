import { getTradingOptionDescription } from './chatUiHelpers';

export const KNOWN_WIZARD_STEPS = {
    instrument: { stepNumber: 1, totalSteps: 5, hasCustom: false },
    pair: { stepNumber: 1, totalSteps: 5, hasCustom: false },
    symbol: { stepNumber: 1, totalSteps: 5, hasCustom: false },
    asset_symbol: { stepNumber: 1, totalSteps: 5, hasCustom: false },
    timeframe: { stepNumber: 2, totalSteps: 5, hasCustom: false },
    interval: { stepNumber: 2, totalSteps: 5, hasCustom: false },
    period: { stepNumber: 3, totalSteps: 5, hasCustom: true },
    duration: { stepNumber: 3, totalSteps: 5, hasCustom: true },
    strategy: { stepNumber: 4, totalSteps: 5, hasCustom: true },
    entry_rules: { stepNumber: 4, totalSteps: 5, hasCustom: true },
    rules: { stepNumber: 4, totalSteps: 5, hasCustom: true },
    entry_strategy: { stepNumber: 4, totalSteps: 5, hasCustom: true },
    condition: { stepNumber: 4, totalSteps: 5, hasCustom: true },
    direction: { stepNumber: 4, totalSteps: 5, hasCustom: true },
    exit: { stepNumber: 5, totalSteps: 5, hasCustom: true },
    exits: { stepNumber: 5, totalSteps: 5, hasCustom: true },
    tp: { stepNumber: 5, totalSteps: 5, hasCustom: true },
    sl: { stepNumber: 5, totalSteps: 5, hasCustom: true },
    stop_loss: { stepNumber: 5, totalSteps: 5, hasCustom: true },
    take_profit: { stepNumber: 5, totalSteps: 5, hasCustom: true },
};

export function extractQuestionTitle(aiMsg) {
    if (!aiMsg) return '';
    if (aiMsg.question_title) return aiMsg.question_title;
    if (aiMsg.question) return aiMsg.question;

    const text = (aiMsg.text || aiMsg.reply || '').trim();
    if (text) {
        const qMatches = text.match(/([^.?!:\n]+\?)/g);
        if (qMatches && qMatches.length > 0) {
            return qMatches[qMatches.length - 1].trim();
        }
        const sentences = text.split(/(?<=[.!\n])\s+/);
        if (sentences.length > 0) return sentences[sentences.length - 1].trim();
    }

    if (aiMsg.step_badge) return aiMsg.step_badge;
    return '';
}

export function extractQuestionDescription(aiMsg) {
    if (aiMsg?.question_description) return aiMsg.question_description;
    if (aiMsg?.description) return aiMsg.description;
    return '';
}

export function formatWizardOption(opt, stepKey) {
    const val = typeof opt === 'string' ? opt : (opt.value || opt.label || opt.title || '');
    let lbl = typeof opt === 'string' ? opt : (opt.label || opt.title || opt.value || '');
    if (stepKey === 'timeframe' && ['60min', '60m', '1h'].includes(lbl.toLowerCase())) {
        lbl = '1hour';
    }
    const dynamicDesc = (typeof opt === 'object' && (opt.description || opt.desc)) ? (opt.description || opt.desc) : '';
    return {
        label: lbl,
        description: dynamicDesc || getTradingOptionDescription(val, lbl),
        value: val,
        is_custom: Boolean(typeof opt === 'object' && opt.is_custom)
    };
}
