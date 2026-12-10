'use client';

import { useCallback, useEffect, useRef } from 'react';
import { toast } from '@/components/toast';
import { validateChartFileMetadata, validateDataUrlChart } from '../utils/chartAttachmentHelpers';

function readImageDimensions(src) {
    return new Promise((resolve) => {
        if (typeof Image === 'undefined') {
            resolve({ width: null, height: null, ok: true });
            return;
        }
        const img = new Image();
        img.onload = () => resolve({
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
            ok: true,
        });
        img.onerror = () => resolve({ width: null, height: null, ok: false });
        img.src = src;
    });
}

/**
 * Manages chart attachment preparation, validation, and object URL cleanup.
 */
export function useChartAttachmentPrep({ pendingRequest, setAttachmentDraft, t }) {
    const attachmentPrepIdRef = useRef(0);
    const previewObjectUrlRef = useRef(null);

    const revokePreviewObjectUrl = useCallback(() => {
        if (previewObjectUrlRef.current && typeof URL !== 'undefined' && URL.revokeObjectURL) {
            URL.revokeObjectURL(previewObjectUrlRef.current);
            previewObjectUrlRef.current = null;
        }
    }, []);

    useEffect(() => () => revokePreviewObjectUrl(), [revokePreviewObjectUrl]);

    const clearAttachmentDraft = useCallback(() => {
        attachmentPrepIdRef.current += 1;
        revokePreviewObjectUrl();
        setAttachmentDraft(null);
    }, [revokePreviewObjectUrl, setAttachmentDraft]);

    const prepareImageFile = useCallback((file, fallbackName = 'Chart Screenshot') => {
        if (!file) return;
        const prepId = ++attachmentPrepIdRef.current;
        revokePreviewObjectUrl();

        const metaCheck = validateChartFileMetadata(file);
        if (!metaCheck.ok) {
            toast.error(metaCheck.error);
            setAttachmentDraft({
                id: prepId,
                name: file.name || fallbackName,
                type: file.type || '',
                status: 'failed',
                url: null,
                error: metaCheck.error,
            });
            return;
        }

        const previewUrl = typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(file) : null;
        if (previewUrl) previewObjectUrlRef.current = previewUrl;

        setAttachmentDraft({
            id: prepId,
            name: file.name || fallbackName,
            type: metaCheck.mimeType,
            status: 'preparing',
            previewUrl,
            url: null,
            error: null,
        });

        const reader = new FileReader();
        reader.onload = async (event) => {
            if (attachmentPrepIdRef.current !== prepId) return;
            const rawUrl = event?.target?.result;
            const dims = await readImageDimensions(rawUrl);
            if (attachmentPrepIdRef.current !== prepId) return;

            if (!dims.ok) {
                const errMsg = 'Could not decode image file. Please try another PNG, JPEG, or WebP screenshot.';
                toast.error(errMsg);
                setAttachmentDraft({
                    id: prepId,
                    name: file.name || fallbackName,
                    type: metaCheck.mimeType,
                    status: 'failed',
                    previewUrl,
                    url: null,
                    error: errMsg,
                });
                return;
            }

            const dataCheck = validateDataUrlChart(rawUrl, dims.width, dims.height);
            if (!dataCheck.ok) {
                toast.error(dataCheck.error);
                setAttachmentDraft({
                    id: prepId,
                    name: file.name || fallbackName,
                    type: metaCheck.mimeType,
                    status: 'failed',
                    previewUrl,
                    url: null,
                    error: dataCheck.error,
                });
                return;
            }

            revokePreviewObjectUrl();
            setAttachmentDraft({
                id: prepId,
                name: file.name || fallbackName,
                type: dataCheck.mimeType,
                status: 'ready',
                url: rawUrl,
                width: dims.width,
                height: dims.height,
                error: null,
            });
        };
        reader.onerror = () => {
            if (attachmentPrepIdRef.current !== prepId) return;
            const errMsg = 'Failed to read image file. Please try again.';
            toast.error(errMsg);
            setAttachmentDraft({
                id: prepId,
                name: file.name || fallbackName,
                type: metaCheck.mimeType,
                status: 'failed',
                previewUrl,
                url: null,
                error: errMsg,
            });
        };
        reader.readAsDataURL(file);
    }, [revokePreviewObjectUrl, setAttachmentDraft]);

    const prepareDataUrlAttachment = useCallback(async (dataUrl, name, fallbackType = 'image/png') => {
        if (!dataUrl || typeof dataUrl !== 'string') return;
        const prepId = ++attachmentPrepIdRef.current;
        revokePreviewObjectUrl();
        const dims = await readImageDimensions(dataUrl);
        if (attachmentPrepIdRef.current !== prepId) return;

        const dataCheck = validateDataUrlChart(dataUrl, dims.width, dims.height);
        if (!dataCheck.ok) {
            toast.error(dataCheck.error);
            setAttachmentDraft({
                id: prepId,
                name,
                type: fallbackType,
                status: 'failed',
                url: null,
                error: dataCheck.error,
            });
            return;
        }
        setAttachmentDraft({
            id: prepId,
            name,
            type: dataCheck.mimeType || fallbackType,
            status: 'ready',
            url: dataUrl,
            width: dims.width,
            height: dims.height,
            error: null,
        });
    }, [revokePreviewObjectUrl, setAttachmentDraft]);

    const handleFileSelect = useCallback((e) => {
        if (pendingRequest) return;
        const files = e.target.files;
        if (!files || files.length === 0) return;
        if (files.length > 1) {
            toast.error('Only one chart image can be sent per message. Please select a single image.');
            e.target.value = '';
            return;
        }
        prepareImageFile(files[0], t('aiAssistant.index.imageAttachment', 'Image Attachment'));
        e.target.value = '';
    }, [pendingRequest, prepareImageFile, t]);

    const handlePaste = useCallback((e) => {
        if (pendingRequest) return;
        const items = e.clipboardData?.items;
        if (!items) return;
        const imageFiles = [];
        for (let i = 0; i < items.length; i++) {
            if (items[i].type && items[i].type.startsWith('image/')) {
                const file = items[i].getAsFile();
                if (file) imageFiles.push(file);
            }
        }
        if (imageFiles.length > 1) {
            toast.error('Only one chart image can be sent per message.');
            return;
        }
        if (imageFiles.length === 1) {
            prepareImageFile(imageFiles[0], 'Pasted Screenshot.png');
        }
    }, [pendingRequest, prepareImageFile]);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        if (pendingRequest) return;
        const files = e.dataTransfer?.files;
        if (!files || files.length === 0) return;
        if (files.length > 1) {
            toast.error('Only one chart image can be sent per message. Please drop a single image.');
            return;
        }
        prepareImageFile(files[0], t('aiAssistant.index.imageAttachment', 'Image Attachment'));
    }, [pendingRequest, prepareImageFile, t]);

    return {
        clearAttachmentDraft,
        prepareImageFile,
        prepareDataUrlAttachment,
        handleFileSelect,
        handlePaste,
        handleDrop,
    };
}

