'use client';

import { useEffect, useState } from 'react';
import { mockWebsiteContent } from '@/mock';
import { repositories } from '@/services/repositories';
import type { PublicCourseSummary, Testimonial, WebsiteContent } from '@/types';

export function useWebsiteContent() {
  const [content, setContent] = useState<WebsiteContent>(mockWebsiteContent);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    repositories.websiteContent
      .getWebsiteContent()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { content, isLoading };
}

export function usePublicCourses() {
  const [courses, setCourses] = useState<PublicCourseSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    repositories.courses
      .getPublicCourses()
      .then((data) => {
        if (active) setCourses(data);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { courses, isLoading };
}

export function usePublicTestimonials() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    repositories.testimonials
      .getPublishedTestimonials()
      .then((data) => {
        if (active) setTestimonials(data);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { testimonials, isLoading };
}
