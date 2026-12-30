"use client";
import React from 'react';
import { cleanOptional } from '@/rendering/recordedClasses/utils/displayText';
import Link from 'next/link';
import { useApiData } from '@/rendering/recordedClasses/hooks/useApiData';
import { useClassDetail } from '@/rendering/recordedClasses/hooks/useClassDetail';
import ClassDialogs from '@/rendering/recordedClasses/student/ClassDialogs';
import CurriculumList from '@/rendering/recordedClasses/student/CurriculumList';
import PaymentNotice from '@/rendering/recordedClasses/student/PaymentNotice';
import { capitalize, formatLessonCount, formatTotalDuration } from '@/rendering/recordedClasses/utils/format';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import Breadcrumbs from '../../components/Breadcrumbs';
import CourseCard from '../../components/CourseCard';
import EduIcon from '../../components/EduIcon';
import { EmptyState, LoadError, SkeletonBar } from '../../components/Status';
import { LEVEL_LABELS } from '../../constants';
import { useMyCourses } from '../../hooks/useMyCourses';
import { toCategories } from '../../utils/subjects';
// import CertificateSection from './CertificateSection';
import EnrollPanel from './EnrollPanel';
import ui from '../../styles/ui.module.scss';
import styles from './courseDetail.module.scss';

const RELATED_COUNT = 3;
const COURSES_LINK = { label: 'Courses', href: '/education/courses' };

function DetailSkeleton() {
  return (
    <div className={styles.layout} role="status" aria-busy="true" aria-label="Loading course">
      <div className={styles.header}>
        <div className={styles.loadingLines}>
          <SkeletonBar width="40%" />
          <SkeletonBar width="85%" height={46} />
          <SkeletonBar />
          <SkeletonBar width="60%" />
        </div>
      </div>
      <div className={styles.enroll}>
        <SkeletonBar height={220} />
        <div className={styles.enrollBody}><SkeletonBar width="50%" height={26} /><SkeletonBar height={48} /></div>
      </div>
      <div className={styles.content}>
        <div className={styles.loadingLines}>{[0, 1, 2, 3].map((i) => <SkeletonBar key={i} height={52} />)}</div>
      </div>
    </div>
  );
}

/** Courses in the same subject. A suggestion only, so it stays hidden while loading or on failure. */
function RelatedCourses({ course }) {
  const { byId } = useMyCourses();
  const { data } = useApiData(
    course.category_id ? `related-${course.id}` : null,
    () => studentClassesApi.list({ category_id: course.category_id, limit: RELATED_COUNT + 1 }),
  );
  const related = (data || []).filter((item) => item.id !== course.id).slice(0, RELATED_COUNT);
  if (!related.length) return null;
  return (
    <section className={ui.section} aria-labelledby="related">
      <div className={ui.sectionHead}>
        <h2 id="related" className={ui.h2}>Where to go <strong>next</strong></h2>
      </div>
      <div className={ui.courseGrid}>
        {related.map((item) => <CourseCard key={item.id} course={item} enrollment={byId[item.id]} />)}
      </div>
    </section>
  );
}

export default function CourseDetail({ slug }) {
  const detail = useClassDetail(slug);
  const { cls: course, error, loading, reload, payment, enroll, openLesson } = detail;

  if (loading) return <DetailSkeleton />;
  if (error) {
    return (
      <>
        <Breadcrumbs items={[COURSES_LINK]} current="Course" />
        {error.status === 404 ? (
          <EmptyState title="Course not found" text="It may have been removed or is not published.">
            <Link href="/education/courses" className={ui.btnPrimary}>Browse courses</Link>
          </EmptyState>
        ) : <LoadError error={error} onRetry={reload} />}
      </>
    );
  }

  const [category] = toCategories([{ id: course.category_id, name: course.recorded_class_categories?.name }]);

  return (
    <>
      <PaymentNotice payment={payment} cls={course} enroll={enroll} />
      <div className={styles.layout}>
        {course.thumbnail_url && (
          <div
            className={styles.backdrop}
            style={{ backgroundImage: `url(${JSON.stringify(course.thumbnail_url)})` }}
            aria-hidden="true"
          />
        )}
        <header className={styles.header}>
          <Breadcrumbs
            items={category.name
              ? [COURSES_LINK, { label: category.name, href: `/education/categories/${encodeURIComponent(category.slug)}` }]
              : [COURSES_LINK]}
            current={course.title}
          />
          <h1 className={ui.title}>{course.title}</h1>
          <p className={ui.lead}>{course.short_description}</p>
          <div className={`${ui.meta} ${styles.meta}`}>
            <span><EduIcon name="level" size={16} />{LEVEL_LABELS[course.level] || course.level}</span>
            <span><EduIcon name="lessons" size={16} />{formatLessonCount(course.total_lessons_count)}</span>
            <span><EduIcon name="clock" size={16} />{formatTotalDuration(course.total_duration_seconds)}</span>
            {cleanOptional(course.instructor_name) && <span>By {course.instructor_name}</span>}
            {course.language && <span>{capitalize(course.language)}</span>}
          </div>
        </header>

        <EnrollPanel course={course} enroll={enroll} />

        <div className={styles.content}>
          <section className={ui.panel} aria-labelledby="about">
            <h2 id="about" className={ui.h2}>About this <strong>course</strong></h2>
            <p className={styles.about}>{course.description}</p>
            {course.tags?.length > 0 && (
              <div className={styles.tags}>{course.tags.map((tag) => <span key={tag} className={ui.tag}>{tag}</span>)}</div>
            )}
          </section>

          <section aria-labelledby="curriculum">
            <h2 id="curriculum" className={ui.h2}>Lessons</h2>
            <div className={styles.curriculum}>
              {course.sections?.length ? (
                <CurriculumList sections={course.sections} showPreview={course.enrollment_status !== 'active'} onSelect={openLesson} />
              ) : <EmptyState title="No lessons yet" />}
            </div>
          </section>

          {/* <CertificateSection courseTitle={course.title} /> */}

          <p className={ui.muted}>
            This course is for education only and is not financial advice. Trading leveraged products can lose you
            more than you expect, so practise on a demo account first.
          </p>
        </div>
      </div>

      <RelatedCourses course={course} />
      <ClassDialogs detail={detail} />
    </>
  );
}
