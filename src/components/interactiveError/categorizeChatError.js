'use client';

/**
 * Common Chat Error Categorization Utility
 *
 * Categorizes errors across AI Assistant, AI Bot Builder (Strategy Studio), and other chat interfaces into:
 * - 'credits': User out of LW Credits -> Upgrade Plan & Get Credits
 * - 'api_unavailable': Server down / Failed to fetch / 502 / 503 / Network failure -> Try Again Later
 * - 'general': Unexpected error / validation -> Try Again
 */
export function categorizeChatError(errOrBody, status) {
    const text = String(
        errOrBody?.error ||
        errOrBody?.message ||
        errOrBody?.detail ||
        (typeof errOrBody === 'string' ? errOrBody : '')
    ).toLowerCase();

    const errorCode = String(
        errOrBody?.error_code ||
        errOrBody?.code ||
        errOrBody?.data?.detail?.code ||
        errOrBody?.data?.detail?.error_code ||
        errOrBody?.detail?.code ||
        errOrBody?.detail?.error_code ||
        ''
    ).toUpperCase();

    const resolvedStatus = status || errOrBody?.status || errOrBody?.statusCode || 0;

    if (resolvedStatus === 413) {
        return {
            errorType: 'general',
            title: 'Image Too Large',
            message: errOrBody?.message || 'The uploaded chart image exceeds the maximum allowed size (HTTP 413). Please use a smaller PNG, JPEG, or WebP under 5 MB.',
            suggestion: 'Try cropping or exporting a smaller chart screenshot and re-attaching it.',
            action: 'retry',
            actionLabel: 'Try Again',
            actionUrl: null,
            statusTag: 'HTTP 413',
            statusCode: 413,
            rawError: text,
        };
    }

    if (resolvedStatus === 415) {
        return {
            errorType: 'general',
            title: 'Unsupported Image Format',
            message: errOrBody?.message || 'The uploaded file format is not supported (HTTP 415). Please use a static PNG, JPEG, or WebP image.',
            suggestion: 'Re-attach a static PNG, JPEG, or WebP chart screenshot.',
            action: 'retry',
            actionLabel: 'Try Again',
            actionUrl: null,
            statusTag: 'HTTP 415',
            statusCode: 415,
            rawError: text,
        };
    }

    if (resolvedStatus === 422) {
        const detailMsg = errOrBody?.data?.detail?.message || errOrBody?.detail?.message || errOrBody?.message;
        const isMissingImage = errorCode === 'IMAGE_ATTACHMENT_MISSING';
        return {
            errorType: 'general',
            title: isMissingImage
                ? 'Chart Attachment Missing'
                : (errorCode ? `Invalid Chart Request (${errorCode})` : 'Invalid Request'),
            message: detailMsg || (isMissingImage
                ? 'The chart image was not received with your message. Please re-attach the chart and try again.'
                : 'The server could not process the chart attachment or request parameters.'),
            suggestion: isMissingImage
                ? 'Re-attach or retry preparing your chart image before sending.'
                : 'Check your chart attachment and try again.',
            action: 'retry',
            actionLabel: 'Try Again',
            actionUrl: null,
            statusTag: errorCode || 'HTTP 422',
            statusCode: 422,
            rawError: text,
        };
    }

    // 1. Check for Credit / Balance issues (strict checking: ONLY 402 or explicit credit exhaustion code)
    const isCredits =
        (resolvedStatus === 402 ||
         errorCode === 'INSUFFICIENT_CREDITS' ||
         errorCode === 'OUT_OF_CREDITS' ||
         errorCode === 'NO_CREDITS' ||
         ((resolvedStatus === 400 || resolvedStatus === 403) && (
             text.includes('insufficient credits') ||
             text.includes('out of credits') ||
             text.includes('not enough credits')
         ))) &&
        resolvedStatus < 500 &&
        resolvedStatus !== 0;

    if (isCredits) {
        return {
            errorType: 'credits',
            title: 'Insufficient LW Credits',
            message: 'You have run out of LW credits to continue chatting and generating insights.',
            suggestion: 'Top up your credits or upgrade your subscription plan to unlock full AI capabilities.',
            action: 'upgrade',
            actionLabel: 'Upgrade Plan & LW Credits',
            actionUrl: '/subscription-plans',
            statusTag: 'No Credits',
            statusCode: resolvedStatus || 402,
            rawError: text,
        };
    }

    // Check if error is an internal client JavaScript runtime exception (not a network failure)
    const isJsClientException =
        (errOrBody instanceof TypeError || errOrBody instanceof ReferenceError || errOrBody instanceof SyntaxError) &&
        !text.includes('failed to fetch') &&
        !text.includes('load failed') &&
        !text.includes('network');

    // 2. Check for Network / Server / API offline / Failed to fetch
    const isApiOffline =
        !isJsClientException &&
        (
            (resolvedStatus >= 500 && resolvedStatus <= 504) ||
            errOrBody?.isMaintenance ||
            text.includes('failed to fetch') ||
            text.includes('network') ||
            text.includes('connection') ||
            text.includes('econnrefused') ||
            text.includes('timeout') ||
            text.includes('unreachable') ||
            text.includes('unavailable') ||
            text.includes('service unavailable') ||
            text.includes('load failed') ||
            text.includes('cors')
        );

    if (isApiOffline) {
        return {
            errorType: 'api_unavailable',
            title: 'AI Service Temporarily Unavailable',
            message: 'Unable to communicate with the Lunar Wolf AI API at this moment. The backend service may be offline or restarting.',
            suggestion: 'Please try again in a few moments. Your request has been preserved and can be retried immediately.',
            action: 'retry',
            actionLabel: 'Try Again',
            actionUrl: null,
            statusTag: 'Service Offline',
            statusCode: resolvedStatus || 0,
            rawError: text || 'Failed to fetch',
        };
    }

    // 3. Fallback General Error
    return {
        errorType: 'general',
        title: 'Unable to Process AI Request',
        message: errOrBody?.error || errOrBody?.message || (typeof errOrBody === 'string' ? errOrBody : 'An unexpected error occurred while processing your request.'),
        suggestion: 'Please refine your prompt or try again.',
        action: 'retry',
        actionLabel: 'Try Again',
        actionUrl: null,
        statusTag: 'Request Failed',
        statusCode: resolvedStatus || 400,
        rawError: text,
    };
}

export default categorizeChatError;
