export function inlinePdfGaugeColors(report) {
    const view = report.ownerDocument.defaultView;
    if (!view) return;

    for (const property of ['fill', 'stroke', 'stop-color']) {
        const elements = report.querySelectorAll(`[class*="gaugeSvg"] [${property}^="var("]`);
        for (const element of elements) {
            const color = view.getComputedStyle(element).getPropertyValue(property);
            if (color) element.setAttribute(property, color);
        }
    }
}
