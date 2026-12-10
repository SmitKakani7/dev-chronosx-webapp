export const isChatErrorMessage = (m) => Boolean(m && (m.role === 'error' || m.isError === true));

/**
 * Appends an error bubble while guaranteeing only ONE error bubble exists in the chat.
 * Removes any previous error bubbles (and the optional placeholder) before appending.
 */
export const appendSingleErrorMessage = (prev, errorMessage, placeholderId = null) => [
    ...(prev || []).filter((m) => !isChatErrorMessage(m) && (!placeholderId || m.id !== placeholderId)),
    errorMessage,
];

/** Index of the last error message, so only that one is rendered. */
export const getLastErrorIndex = (messages) => {
    if (!Array.isArray(messages)) return -1;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
        if (isChatErrorMessage(messages[i])) return i;
    }
    return -1;
};
