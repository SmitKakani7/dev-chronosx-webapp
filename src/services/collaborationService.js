// Sends a collaboration enquiry through the existing contact API (/api/v1/contact).

const buildMessage = ({ collaborationType, platform, company, description }) => {
    const lines = [
        '[Collaboration Enquiry]',
        `Collaboration Type: ${collaborationType}`,
        `Trading Platform: ${platform || 'Not specified'}`,
        `Company / Business: ${company?.trim() || 'Not specified'}`,
        '',
        description.trim(),
    ];
    return lines.join('\n');
};

export async function submitCollaborationEnquiry(form) {
    const response = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            country: form.country.trim(),
            phone: form.phone.trim(),
            message: buildMessage(form),
        }),
    });

    let result = null;
    try {
        result = await response.json();
    } catch {
        result = null;
    }

    if (!response.ok || !result?.success) {
        throw new Error(result?.error || 'Unable to submit your request right now. Please try again.');
    }
    return result;
}

export function validateCollaborationEnquiry(form) {
    if (!form.name.trim()) return 'Please enter your full name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Please enter a valid email address.';
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 6) return 'Please enter a valid phone / WhatsApp number.';
    if (!form.country.trim()) return 'Please select your country.';
    if (!form.collaborationType) return 'Please select a collaboration type.';
    if (form.description.trim().length < 10) return 'Please describe your requirements (at least 10 characters).';
    return null;
}
