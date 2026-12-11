'use client';

import React from 'react';
import CommonSectionHeader from '@/components/CommonSectionHeader';

export default function BotSuiteHeader({ title, subtitle, rightAction, badge = 'LUNAR WOLF AI TRADING BOT SUITE', ...rest }) {
    return (
        <CommonSectionHeader
            badge={badge}
            title={title}
            subtitle={subtitle}
            rightAction={rightAction}
            {...rest}
        />
    );
}
