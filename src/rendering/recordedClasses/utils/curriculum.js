/** All lessons of a class in the order of its sections. */
export function flattenLessons(sections) {
    return (sections || []).flatMap((section) => section.lessons || []);
}

export function hasStarted(sections) {
    return flattenLessons(sections).some((lesson) => lesson.progress);
}

/** Where "Start / Continue learning" should go: started, then unfinished, then first. */
export function getResumeLesson(sections) {
    const open = flattenLessons(sections).filter((lesson) => !lesson.is_locked);
    return open.find((lesson) => lesson.progress && !lesson.progress.is_completed)
        || open.find((lesson) => !lesson.progress?.is_completed)
        || open[0]
        || null;
}

export function getNextLesson(sections, lessonId) {
    const lessons = flattenLessons(sections);
    const index = lessons.findIndex((lesson) => lesson.id === lessonId);
    return index >= 0 ? lessons.slice(index + 1).find((lesson) => !lesson.is_locked) || null : null;
}

/** Class progress shown until the server sends its own number with the first tracking call. */
export function getLocalCompletion(sections) {
    const lessons = flattenLessons(sections);
    if (!lessons.length) return 0;
    return (lessons.filter((lesson) => lesson.progress?.is_completed).length / lessons.length) * 100;
}

export function moveItem(list, from, to) {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
}
