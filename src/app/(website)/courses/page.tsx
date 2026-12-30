import type { Metadata } from 'next';
import { CoursesCatalogClient } from '@/components/website/courses/CoursesCatalogClient';
import { PageBanner } from '@/components/website/shared/PageBanner';
import {
  getServerPublicCourses,
  getServerWebsiteContent,
  getSiteUrl,
} from '@/lib/server/publicData';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getServerWebsiteContent();
  const siteUrl = getSiteUrl();
  return {
    title: 'Mobile Repairing Courses',
    description: `Explore structured mobile repairing courses, hardware diagnostics, micro-soldering, and software training offered by ${content.company.name}.`,
    alternates: { canonical: `${siteUrl}/courses` },
  };
}

export default async function CoursesPage() {
  const courses = await getServerPublicCourses();

  return (
    <>
      <PageBanner
        eyebrow="Course Catalog"
        title="Mobile Repairing Courses"
        description="Browse published beginner-to-advanced training tracks covering smartphone hardware, chip-level repairing, micro-soldering, software troubleshooting, and display refurbishing."
        imageUrl="/images/website/training/training-workbench.jpg"
        imageAlt="Mobile repairing tools and training desk"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Courses' },
        ]}
      />

      <section className="site-section bg-white">
        <div className="site-container">
          <CoursesCatalogClient courses={courses} />
        </div>
      </section>
    </>
  );
}
