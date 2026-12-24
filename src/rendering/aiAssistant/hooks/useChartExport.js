import { toast } from '@/components/toast';
import { tr } from '@/lib/i18n';

export function useChartExport({
    chartRef,
    activeSymbolClean,
    onAttachScreenshot,
    setCameraDropdownOpen
}) {
    const downloadChartImage = () => {
        if (!chartRef.current) return;
        const canvas = chartRef.current.takeScreenshot();
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `${activeSymbolClean}_chart.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast(tr('aiAssistant.useChartExport.downloaded', 'Chart downloaded as {{name}}_chart.png', { name: activeSymbolClean }));
        if (setCameraDropdownOpen) setCameraDropdownOpen(false);
    };

    const copyChartImageToClipboard = () => {
        if (!chartRef.current) return;
        const canvas = chartRef.current.takeScreenshot();
        canvas.toBlob(async (blob) => {
            if (!blob) return;
            try {
                await navigator.clipboard.write([
                    new ClipboardItem({ 'image/png': blob }),
                ]);
                toast(tr('aiAssistant.useChartExport.copied', 'Chart screenshot copied to clipboard!'));
            } catch (err) {
                console.error('Copy screenshot error:', err);
                toast(tr('aiAssistant.useChartExport.copyFailed', 'Could not copy image to clipboard.'));
            }
        });
        if (setCameraDropdownOpen) setCameraDropdownOpen(false);
    };

    const attachChartToChat = () => {
        if (!chartRef.current) return;
        const canvas = chartRef.current.takeScreenshot();
        const dataUrl = canvas.toDataURL('image/png');
        if (onAttachScreenshot) {
            onAttachScreenshot({
                name: `${activeSymbolClean}_chart.png`,
                url: dataUrl,
                type: 'image/png',
            });
            toast(tr('aiAssistant.useChartExport.attached', 'Chart screenshot attached to chat message!'));
        } else {
            toast(tr('aiAssistant.useChartExport.captured', 'Chart screenshot captured!'));
        }
        if (setCameraDropdownOpen) setCameraDropdownOpen(false);
    };

    return {
        downloadChartImage,
        copyChartImageToClipboard,
        attachChartToChat
    };
}
