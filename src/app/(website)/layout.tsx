import { TopContactBar } from '@/components/website/layout/TopContactBar';
import { WebsiteNavbar } from '@/components/website/layout/Navbar';
import { WebsiteFooter } from '@/components/website/layout/Footer';
import { FloatingWhatsApp } from '@/components/website/shared/FloatingWhatsApp';
import {
  getDemoCourseFromList,
  getServerPublicCourses,
  getServerWebsiteContent,
} from '@/lib/server/publicData';

export const revalidate = 60;

export default async function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [content, courses] = await Promise.all([
    getServerWebsiteContent(),
    getServerPublicCourses(),
  ]);
  const demoCourse = getDemoCourseFromList(courses);

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-white text-[#0F172A]">
      <TopContactBar content={content} />
      <WebsiteNavbar content={content} demoCourse={demoCourse} />
      <main id="main-content" className="min-w-0 flex-1">
        {children}
      </main>
      <WebsiteFooter content={content} courses={courses} />
      <FloatingWhatsApp
        phoneOrUrl={content.social.whatsappUrl || content.contact.mobileNumber}
      />
    </div>
  );
}
